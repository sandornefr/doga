using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Threading.RateLimiting;
using KandoTest;

var builder = WebApplication.CreateBuilder(args);

// Rate Limiter beállítása (IP alapú)
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", httpContext =>
    {
        // IP cím alapján particionálunk (vagy 'global' ha nem elérhető)
        var clientIp = httpContext.Connection.RemoteIpAddress?.ToString() ?? "global";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: clientIp,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                AutoReplenishment = true,
                PermitLimit = 60,           // 60 kérés
                Window = TimeSpan.FromMinutes(1) // percenként
            });
    });
});

// CORS – GitHub Pages + helyi fejlesztés + iskolai szerver
builder.Services.AddCors(o => {
    o.AddDefaultPolicy(p =>
        p.WithOrigins(
            "https://sandornefr.github.io",
            "https://sandorpeteer.github.io",
            "http://localhost:5500",
            "http://127.0.0.1:5500",
            "http://localhost:3000",
            "https://agazati.up.railway.app"
        ).AllowAnyHeader().AllowAnyMethod());
    o.AddPolicy("AllowAll", p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var dbPath = builder.Configuration["DB_PATH"] ?? "kando.db";
var db = new Database(dbPath);
builder.Services.AddSingleton(db);

var app = builder.Build();
app.UseCors();
app.UseRateLimiter(); // Ráhelyezzük a rate limitert a pipeline-ra

// Adatbázis inicializálás
db.Initialize();
db.InitIktBeadas();
db.InitIktTeendo();
db.InitIktErtekeles();
db.InitOktatoJogok();
db.MigrateChatChannel();
db.MigrateDuelTime();
// Piton Professzor (bot) – gép elleni meccshez (mindig létezik)
db.UpsertUser("Piton", "Professzor", "bot@kkszki.hu", BCrypt.Net.BCrypt.HashPassword("KandoBotNemBelephet!2024"), "tanulo");
// Teszt tanulói fiók (tanári teszteléshez – diák nézet, számonkérés, stb.)
db.UpsertUser("Teszt", "Elek", "tesztelek@kkszki.hu", BCrypt.Net.BCrypt.HashPassword("Teszt2026!"), "tanulo");
// Egyszeri adatjavítás: 11. évfolyamtól nincs csoportbontás -> régi csoportértékek törlése.
// Előtte ellenőrzött mentés; a "kesz" jelzés miatt csak egyszer fut le. Hiba esetén a szerver
// ettől még elindul (és a következő induláskor újra próbálkozik).
if (!(db.GetConfig("migracio_csoport_11_tol") ?? "").StartsWith("kesz"))
{
    try
    {
        var mentes = db.CreateBackup("csoport_migracio");
        var erintett = db.CsoportTorles11Tol();
        db.SetConfig("migracio_csoport_11_tol", $"kesz: {erintett} tanulo, {DateTime.Now:yyyy-MM-dd HH:mm}, mentes: {Path.GetFileName(mentes)}");
        Console.WriteLine($"[migracio] 11. evfolyamtol csoport torolve: {erintett} tanulo (mentes: {mentes})");
    }
    catch (Exception ex) { Console.WriteLine($"[migracio] csoport_11_tol HIBA: {ex.Message}"); }
}

// Alapértelmezés csak akkor, ha még nincs évfolyama – a tanár által választott évfolyam
// (portál → Teszt Elek) újraindításkor is megmarad.
db.EnsureTesztElekAlapertek();

// Környezeti változók
var secretKey    = app.Configuration["SECRET_KEY"]    ?? "kando-secret-change-in-production!";
var adminEnvUser = app.Configuration["ADMIN_USERNAME"] ?? "admin";
var adminEnvPass = app.Configuration["ADMIN_PASSWORD"] ?? "kandooktato";
var gasUrl       = app.Configuration["GAS_URL"]       ?? "";
var gasAdminPass = app.Configuration["GAS_ADMIN_PASSWORD"] ?? "";

// Admin létrehozása/frissítése – mindig az env változóból (jelszó reset lehetséges)
db.UpsertTeacher(adminEnvUser, BCrypt.Net.BCrypt.HashPassword(adminEnvPass));

// Alapértelmezett oktató felhasználó seed (Railway restart után is megmarad)
// Env változók: SEED_OKTATO_EMAIL, SEED_OKTATO_JELSZO, SEED_OKTATO_VEZETEK, SEED_OKTATO_KERESZT
var seedEmail    = app.Configuration["SEED_OKTATO_EMAIL"];
var seedJelszo   = app.Configuration["SEED_OKTATO_JELSZO"];
var seedVezetek  = app.Configuration["SEED_OKTATO_VEZETEK"]  ?? "Oktató";
var seedKeresztnev = app.Configuration["SEED_OKTATO_KERESZT"] ?? "Alapértelmezett";
if (!string.IsNullOrEmpty(seedEmail) && !string.IsNullOrEmpty(seedJelszo))
{
    db.UpsertUser(seedVezetek, seedKeresztnev, seedEmail,
        BCrypt.Net.BCrypt.HashPassword(seedJelszo), "oktato");
}

// ── Token kezelés ─────────────────────────────────────────────────────────────

string CreateToken(string payloadData)
{
    var payload = $"{payloadData}:{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}";
    using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secretKey));
    var sig = Convert.ToBase64String(hmac.ComputeHash(Encoding.UTF8.GetBytes(payload)));
    return Convert.ToBase64String(Encoding.UTF8.GetBytes($"{payload}.{sig}"));
}

(bool Valid, string Payload) InspectToken(HttpContext ctx)
{
    var auth = ctx.Request.Headers["Authorization"].FirstOrDefault();
    if (auth == null || !auth.StartsWith("Bearer ")) return (false, "");
    try
    {
        var decoded = Encoding.UTF8.GetString(Convert.FromBase64String(auth[7..]));
        var dot = decoded.LastIndexOf('.');
        if (dot == -1) return (false, "");
        var payload = decoded[..dot];
        var sig = decoded[(dot + 1)..];
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secretKey));
        var expected = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        var provided = Convert.FromBase64String(sig);
        if (!CryptographicOperations.FixedTimeEquals(provided, expected)) return (false, "");
        var parts = payload.Split(':');
        if (parts.Length < 2) return (false, "");
        var ts = long.Parse(parts[^1]);
        if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() - ts >= 604800) return (false, ""); // 7 nap
        return (true, payload);
    }
    catch { return (false, ""); }
}

static string NormalizeSchoolEmail(string? raw)
{
    if (string.IsNullOrWhiteSpace(raw)) return "";
    var email = raw.Trim().ToLowerInvariant();
    if (!email.Contains('@')) email += "@kkszki.hu";
    email = email.Replace("@kkszki.hu@kkszki.hu", "@kkszki.hu");
    return email.EndsWith("@kkszki.hu") ? email : "";
}

static bool IsPrivilegedRole(string role) => role is "oktato" or "admin";

// ── Bemenet-ellenőrzés (felhasználói adatok, amik más felületeken megjelennek) ──
// Név: betűk (ékezettel), szóköz, kötőjel, pont – HTML/JS-ben értelmezhető karakter nem lehet benne.
static bool ErvenyesNev(string? s) =>
    !string.IsNullOrWhiteSpace(s) && s.Trim().Length <= 50 &&
    Regex.IsMatch(s.Trim(), @"^[\p{L}\p{M}][\p{L}\p{M} .\-]*$");
// Email helyi része: kisbetű, szám, pont, aláhúzás, kötőjel, plusz (csak új regisztrációnál kötelező).
static bool ErvenyesIskolaiEmail(string email) => Regex.IsMatch(email, @"^[a-z0-9._+\-]+@kkszki\.hu$");
static bool ErvenyesEvfolyam(string? e) => string.IsNullOrEmpty(e) || Database.Evfolyamok.Contains(e);
static bool ErvenyesOsztaly(string? o) => string.IsNullOrEmpty(o) || Regex.IsMatch(o, "^[A-Z]$");
static bool ErvenyesCsoport(string? c) => string.IsNullOrEmpty(c) || Regex.IsMatch(c, "^[a-z0-9]{1,10}$");

(bool Valid, string Identity, string Role) InspectAuthContext(HttpContext ctx)
{
    var (valid, payload) = InspectToken(ctx);
    if (!valid) return (false, "", "");

    var marker = payload.LastIndexOf(':');
    if (marker <= 0) return (false, "", "");

    var principal = payload[..marker];
    var parts = principal.Split('|', 2, StringSplitOptions.TrimEntries);
    var identity = parts[0].Trim().ToLowerInvariant();
    var role = parts.Length > 1 ? parts[1].Trim().ToLowerInvariant() : "";
    if (string.IsNullOrWhiteSpace(identity)) return (false, "", "");
    return (true, identity, role);
}

// Saját adat, admin, vagy oktató a saját (órarendje szerinti) csoportjának tanulójáról.
bool IsSelfOrPrivileged(string tokenIdentity, string tokenRole, string targetEmail) =>
    tokenIdentity.Equals(targetEmail, StringComparison.OrdinalIgnoreCase)
    || (IsPrivilegedRole(tokenRole) && (IsAdminIdentity(tokenIdentity)
        || db.OktatoTanuloi(tokenIdentity, Database.AktualisTanev()).Contains((targetEmail ?? "").Trim())));

static bool IsSafeImageDataUrl(string? value)
{
    if (string.IsNullOrWhiteSpace(value)) return false;
    if (value.Length > 2_000_000) return false;
    var v = value.Trim();
    return v.StartsWith("data:image/png;base64,", StringComparison.OrdinalIgnoreCase)
        || v.StartsWith("data:image/jpeg;base64,", StringComparison.OrdinalIgnoreCase)
        || v.StartsWith("data:image/jpg;base64,", StringComparison.OrdinalIgnoreCase)
        || v.StartsWith("data:image/webp;base64,", StringComparison.OrdinalIgnoreCase)
        || v.StartsWith("data:image/gif;base64,", StringComparison.OrdinalIgnoreCase);
}

static string? SanitizeCodeSnapshot(string? raw)
{
    if (string.IsNullOrWhiteSpace(raw)) return null;
    if (raw.Length > 500_000) return null;

    try
    {
        var node = JsonNode.Parse(raw);
        if (node is not JsonObject root) return null;

        if (root["validationImages"] is JsonObject images)
        {
            foreach (var key in new[] { "html", "css" })
            {
                var value = images[key]?.GetValue<string>();
                if (!IsSafeImageDataUrl(value))
                    images[key] = null;
            }
        }

        return root.ToJsonString(new JsonSerializerOptions { WriteIndented = false });
    }
    catch
    {
        return null;
    }
}

bool ValidateOktato(HttpContext ctx)
{
    var (valid, _, role) = InspectAuthContext(ctx);
    return valid && IsPrivilegedRole(role);
}

// ── Oktatói jogosultságok (OktatoJogok.cs) ───────────────────────────────────
// Admin = Réka (ADMIN_EMAILS, alapból sandornef@kkszki.hu) vagy a környezeti admin felhasználó.
// Az admin minden csomagot, extra szerepet és csoportot lát.
var adminEmails = new HashSet<string>(
    (app.Configuration["ADMIN_EMAILS"] ?? "sandornef@kkszki.hu")
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Select(e => e.ToLowerInvariant()),
    StringComparer.OrdinalIgnoreCase);

bool IsAdminIdentity(string identity) =>
    !string.IsNullOrWhiteSpace(identity)
    && (adminEmails.Contains(identity.Trim()) || identity.Trim().Equals(adminEnvUser, StringComparison.OrdinalIgnoreCase));

bool IsAdmin(HttpContext ctx)
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    return valid && IsPrivilegedRole(role) && IsAdminIdentity(identity);
}

// Van-e az oktatónak ilyen joga (csomag vagy extra szerep); az admin mindig igen.
bool OktatoJog(HttpContext ctx, string kulcs)
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid || !IsPrivilegedRole(role)) return false;
    return IsAdminIdentity(identity) || db.GetOktatoJogok(identity).Contains(kulcs);
}

// A nem admin oktató által látható tanulók (az órarendje csoportjai); null = mindenki (admin).
HashSet<string>? LathatoTanulok(HttpContext ctx)
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid || !IsPrivilegedRole(role)) return new HashSet<string>();
    return IsAdminIdentity(identity) ? null : db.OktatoTanuloi(identity, Database.AktualisTanev());
}

bool LathatoTanulo(HttpContext ctx, string? email)
{
    var l = LathatoTanulok(ctx);
    return l == null || l.Contains((email ?? "").Trim());
}

IResult NincsJog() => Results.Json(new { error = "Ehhez nincs jogosultságod." }, statusCode: 403);

// Oktatói regisztrációs kód (env változóból)
var teacherCode = app.Configuration["TEACHER_CODE"];
if (string.IsNullOrEmpty(teacherCode))
{
    teacherCode = Guid.NewGuid().ToString("N")[..12];
    Console.WriteLine($"[SECURITY] No TEACHER_CODE found. Generated temporary code: {teacherCode}");
}

// Cloudflare Turnstile Secret (env: SECRET_SITE)
var turnstileSecret = app.Configuration["SECRET_SITE"];

// ── Végpontok ─────────────────────────────────────────────────────────────────

// Életjelzés
app.MapGet("/", () => Results.Ok(new { status = "Kandó Teszt Backend fut", version = "1.0" }));

// Oktatói token alapú admin belépés (portál tokennel, jelszó nélkül)
app.MapPost("/api/teachers/token-login", (HttpContext ctx) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var (valid, username, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var adminToken = CreateToken($"{username}|admin");
    return Results.Ok(new { token = adminToken, username });
});

// Bejelentkezés
app.MapPost("/api/auth/login", (LoginRequest req, Database db) =>
{
    var hash = db.GetPasswordHash(req.Username);
    if (hash == null || !BCrypt.Net.BCrypt.Verify(req.Password, hash))
        return Results.Unauthorized();
    var token = CreateToken($"{req.Username}|admin");
    return Results.Ok(new { success = true, token });
})
.RequireRateLimiting("auth");

// Konfiguráció lekérése (mindenki)
app.MapGet("/api/config", (Database db) =>
{
    var mode         = db.GetConfig("test_mode")     ?? "practice";
    var vizsgaKezdes = db.GetConfig("vizsga_kezdes") ?? "";
    var vizsgaVege   = db.GetConfig("vizsga_vege")   ?? "";
    return Results.Ok(new { test_mode = mode, vizsga_kezdes = vizsgaKezdes, vizsga_vege = vizsgaVege });
});

// Konfiguráció módosítása (csak admin)
app.MapPost("/api/config", (HttpContext ctx, ConfigRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    db.SetConfig("test_mode", req.TestMode);
    if (req.VizsgaKezdes != null)
        db.SetConfig("vizsga_kezdes", req.VizsgaKezdes);
    if (req.VizsgaVege != null)
        db.SetConfig("vizsga_vege", req.VizsgaVege);
    return Results.Ok(new { success = true });
});

// Beadás mentése (diák)
app.MapPost("/api/submit", (HttpContext ctx, SubmissionRequest req, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);

    var reqEmail = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(reqEmail))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });
    if (valid && !IsSelfOrPrivileged(tokenIdentity, tokenRole, reqEmail))
        return NincsJog();

    if (req.MaxTotal <= 0 || req.TotalScore < 0 || req.TotalScore > req.MaxTotal)
        return Results.BadRequest(new { error = "Érvénytelen pontszám adatok" });

    var mode = (req.Mode ?? "").Trim().ToLowerInvariant();
    if (mode is not ("live" or "practice")) mode = "practice";

    var subject = (req.Subject ?? "").Trim().ToLowerInvariant();
    if (subject is not ("python" or "web")) subject = "";

    var celHonap = req.CelHonap is >= 3 and <= 5 ? req.CelHonap : null;

    var normalizedReq = req with
    {
        Email = reqEmail,
        Mode = mode,
        Subject = subject,
        CodeSnapshot = SanitizeCodeSnapshot(req.CodeSnapshot),
        CelHonap = celHonap
    };

    var id = db.SaveSubmission(normalizedReq);
    if (celHonap.HasValue && mode == "live")
        db.SetProgressCelHonapMai(reqEmail, celHonap.Value);
    return Results.Ok(new { success = true, id });
});

// Beadások listája (admin) – szűrhető ?osztaly=9A&csoport=1&subject=python&mode=live
app.MapGet("/api/submissions", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var osztaly = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport = ctx.Request.Query["csoport"].FirstOrDefault();
    var subject = ctx.Request.Query["subject"].FirstOrDefault();
    var mode    = ctx.Request.Query["mode"].FirstOrDefault();
    var list = db.GetSubmissions(osztaly, csoport, subject, mode);
    var l = LathatoTanulok(ctx);
    return Results.Ok(l == null ? list : list.Where(x => l.Contains(x.Email)).ToList());
});

// Egy beadás részletei (admin)
app.MapGet("/api/submissions/{id:int}", (HttpContext ctx, int id, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var sub = db.GetSubmission(id);
    if (sub != null && !LathatoTanulo(ctx, sub.Email)) return NincsJog();
    return sub != null ? Results.Ok(sub) : Results.NotFound();
});

// Egy beadás törlése (admin)
app.MapPatch("/api/submissions/{id:int}/scores", (HttpContext ctx, int id, UpdateScoresRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var regi = db.GetSubmission(id);
    if (regi != null && !LathatoTanulo(ctx, regi.Email)) return NincsJog();
    var ok = db.UpdateSubmissionScores(id, req.Scores, req.MaxScores, req.TotalScore, req.MaxTotal);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

app.MapDelete("/api/submissions/{id:int}", (HttpContext ctx, int id, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var regi = db.GetSubmission(id);
    if (regi != null && !LathatoTanulo(ctx, regi.Email)) return NincsJog();
    db.DeleteSubmission(id);
    return Results.Ok(new { success = true });
});

// Tömeges törlés szűrő alapján (admin) – ?osztaly=&csoport=&subject=&mode=
app.MapDelete("/api/submissions", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // tömeges törlés: csak admin
    var osztaly = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport = ctx.Request.Query["csoport"].FirstOrDefault();
    var subject = ctx.Request.Query["subject"].FirstOrDefault();
    var mode    = ctx.Request.Query["mode"].FirstOrDefault();
    var count   = db.DeleteSubmissions(osztaly, csoport, subject, mode);
    return Results.Ok(new { success = true, deleted = count });
});

// Statisztikák (admin/oktató)
app.MapGet("/api/stats", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetStats());
});

// Regisztráció (tanulók + oktatók)
app.MapPost("/api/auth/register", async (RegisterRequest req, Database db) =>
{
    // Email normalizálás és validálás
    var email = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(email))
        return Results.BadRequest(new { error = "Csak @kkszki.hu email cím fogadható el!" });

    var requestedRole = (req.Szerep ?? "tanulo").Trim().ToLowerInvariant();
    if (requestedRole is not ("tanulo" or "oktato"))
        return Results.BadRequest(new { error = "Érvénytelen szerepkör!" });


    if (string.IsNullOrWhiteSpace(req.Vezeteknev) || string.IsNullOrWhiteSpace(req.Keresztnev))
        return Results.BadRequest(new { error = "Kérlek add meg a nevedet!" });
    if (!ErvenyesNev(req.Vezeteknev) || !ErvenyesNev(req.Keresztnev))
        return Results.BadRequest(new { error = "A név csak betűket, szóközt, kötőjelet és pontot tartalmazhat (max. 50 karakter)." });
    if (!ErvenyesIskolaiEmail(email))
        return Results.BadRequest(new { error = "Az email cím csak kisbetűt, számot, pontot, kötőjelet és aláhúzást tartalmazhat." });
    if (requestedRole == "tanulo" && (!ErvenyesEvfolyam(req.Evfolyam?.Trim()) || !ErvenyesOsztaly(req.Osztaly?.Trim()) || !ErvenyesCsoport(req.Csoport?.Trim())))
        return Results.BadRequest(new { error = "Érvénytelen évfolyam, osztály vagy csoport." });

    if (req.Jelszo.Length < 6)
        return Results.BadRequest(new { error = "A jelszó legalább 6 karakter legyen!" });

    if (req.Jelszo != req.JelszoMegerosites)
        return Results.BadRequest(new { error = "A két jelszó nem egyezik!" });

    // 9–10. évfolyamon a csoport kötelező (az űrlap is megköveteli; az F osztálynak nincs csoportja) – D12-86 QA.
    if (requestedRole == "tanulo" && req.Evfolyam?.Trim() is "9" or "10" && req.Osztaly?.Trim() != "F" && string.IsNullOrWhiteSpace(req.Csoport))
        return Results.BadRequest(new { error = "Kérlek válassz csoportot!" });

    // Szakma: tanulónál 11. évfolyamtól kötelező, és csak a listából választható.
    var regSzakma = requestedRole == "tanulo" && !string.IsNullOrWhiteSpace(req.Szakma) ? req.Szakma.Trim() : null;
    if (regSzakma != null && !Database.SzakmakEvfolyamra(req.Evfolyam).Contains(regSzakma))
        return Results.BadRequest(new { error = "Ezen az évfolyamon ez a szakma nem választható!" });
    if (requestedRole == "tanulo" && regSzakma == null && Database.SzakmaKotelezoRegisztracional(req.Evfolyam))
        return Results.BadRequest(new { error = "Kérlek válaszd ki, melyik szakmát tanulod!" });

    // Cloudflare Turnstile ellenőrzés
    if (string.IsNullOrEmpty(req.CaptchaToken))
        return Results.BadRequest(new { error = "Kérlek igazold vissza, hogy nem vagy robot!" });

    if (!string.IsNullOrEmpty(turnstileSecret))
    {
        try
        {
            using var httpClient = new HttpClient();
            var verifyRes = await httpClient.PostAsync("https://challenges.cloudflare.com/turnstile/v0/siteverify",
                new FormUrlEncodedContent(new Dictionary<string, string>
                {
                    { "secret", turnstileSecret },
                    { "response", req.CaptchaToken }
                }));

            if (!verifyRes.IsSuccessStatusCode)
                return Results.BadRequest(new { error = "Captcha ellenőrzési hiba!" });

            var verifyData = await verifyRes.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>();
            if (!verifyData.GetProperty("success").GetBoolean())
                return Results.BadRequest(new { error = "Captcha érvénytelen. Próbáld újra!" });
        }
        catch { return Results.BadRequest(new { error = "Captcha szerver hiba!" }); }
    }

    var hash = BCrypt.Net.BCrypt.HashPassword(req.Jelszo);
    var normalizedReq = req with { Email = email, Szerep = requestedRole, Szakma = regSzakma,
                                   Vezeteknev = req.Vezeteknev.Trim(), Keresztnev = req.Keresztnev.Trim(),
                                   Csoport = Database.NincsCsoportEvfolyam(req.Evfolyam) ? null : req.Csoport };
    var success = db.RegisterUser(normalizedReq, hash);

    if (!success)
        return Results.BadRequest(new { error = "Ez az email cím már regisztrálva van!" });

    // Oktatói fiók: az adminnak (Réka) jóvá kell hagynia, addig nem tud belépni.
    // (Az admin email-címe kivétel, hogy saját magát ne zárhassa ki.)
    if (requestedRole == "oktato" && !IsAdminIdentity(email))
    {
        db.OktatoVarolistara(email);
        return Results.Ok(new { success = true, jovahagyasraVar = true,
            message = "Sikeres regisztráció! Az oktatói fiókodat az adminisztrátornak jóvá kell hagynia – utána tudsz belépni." });
    }

    return Results.Ok(new { success = true, message = "Sikeres regisztráció!" });
})
.RequireRateLimiting("auth");

// Felhasználói bejelentkezés (tanulók + oktatók)
app.MapPost("/api/auth/user-login", (UserLoginRequest req, Database db) =>
{
    var email = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(email))
        return Results.Unauthorized();

    var user = db.GetUserByEmail(email);
    if (user == null || !BCrypt.Net.BCrypt.Verify(req.Jelszo, user.PasswordHash))
        return Results.Unauthorized();

    // Jóváhagyásra váró oktatói fiók (helyes jelszóval is) még nem léphet be.
    if (user.Szerep == "oktato" && db.OktatoJovahagyasraVar(email))
        return Results.Json(new { error = "Az oktatói fiókodat még nem hagyta jóvá az adminisztrátor. Ha sürgős, szólj neki.", jovahagyasraVar = true },
                            statusCode: 403);

    var token = CreateToken($"{email}|{user.Szerep}");
    return Results.Ok(new
    {
        success             = true,
        token,
        szerep              = user.Szerep,
        nev                 = $"{user.Vezeteknev} {user.Keresztnev}",
        email               = user.Email,
        evfolyam            = user.Evfolyam,
        osztaly             = user.Osztaly,
        csoport             = user.Csoport,
        szakma              = user.Szakma,
        mustChangePassword  = user.MustChangePassword,
        needsClassConfirm   = user.NeedsClassConfirm
    });
})
.RequireRateLimiting("auth");

// Felhasználók listája (csak admin/oktató)
app.MapGet("/api/users", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var l = LathatoTanulok(ctx);
    var users = db.GetAllUsers();
    // Nem admin oktató: csak a saját csoportjai tanulói
    return Results.Ok(l == null ? users : users.Where(u => u.Szerep == "tanulo" && l.Contains(u.Email)).ToList());
});

// Felhasználó törlése admin/oktató által
app.MapDelete("/api/users/{email}", (HttpContext ctx, string email, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    var deleted = db.DeleteUser(Uri.UnescapeDataString(email));
    return deleted ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Felhasználó nevének és csoportjának szerkesztése (admin)
app.MapPost("/api/users/{email}/update", (HttpContext ctx, string email, UpdateUserRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    if (string.IsNullOrWhiteSpace(req.Vezeteknev)) return Results.BadRequest(new { error = "A vezetéknév nem lehet üres!" });
    if (string.IsNullOrWhiteSpace(req.Keresztnev)) return Results.BadRequest(new { error = "A keresztnév nem lehet üres!" });
    if (!ErvenyesNev(req.Vezeteknev) || !ErvenyesNev(req.Keresztnev))
        return Results.BadRequest(new { error = "A név csak betűket, szóközt, kötőjelet és pontot tartalmazhat (max. 50 karakter)." });
    if (!ErvenyesEvfolyam(req.Evfolyam?.Trim()) || !ErvenyesOsztaly(req.Osztaly?.Trim()) || !ErvenyesCsoport(req.Csoport?.Trim()))
        return Results.BadRequest(new { error = "Érvénytelen évfolyam, osztály vagy csoport." });
    // 11. évfolyamtól és felnőttképzésben nincs csoport (mint a regisztrációnál és a megerősítésnél).
    var ujEvfolyam = req.Evfolyam?.Trim();
    var ujCsoport = Database.NincsCsoportEvfolyam(ujEvfolyam) ? null : req.Csoport?.Trim();
    var ok = db.UpdateUserBasic(Uri.UnescapeDataString(email), req.Vezeteknev.Trim(), req.Keresztnev.Trim(), ujCsoport, ujEvfolyam, req.Osztaly?.Trim());
    return ok ? Results.Ok(new { success = true }) : Results.NotFound(new { error = "Felhasználó nem található" });
});

// ── Tanévváltás (évfolyam-léptetés) ─────────────────────────────────────────

// Előnézet: minden tanuló a jelenlegi és a rá vonatkozó következő évfolyammal.
// A tanár itt jelöli ki (pipálja ki), kik NE léptessenek (pl. évismétlők).
app.MapGet("/api/admin/evfolyam-leptetes/preview", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    return Results.Ok(db.GetEvfolyamLeptetesPreview());
});

// Tanévváltás műveletei egyszerre csak egyszer futhatnak (dupla kattintás / két nyitott fül ellen),
// és mindegyik előtt ellenőrzött teljes biztonsági mentés készül – ha a mentés nem sikerül,
// a művelet el sem indul.
var tanevvaltasLock = new object();

IResult Mentessel(Database db, string ok, Func<string, IResult> muvelet)
{
    lock (tanevvaltasLock)
    {
        string mentes;
        try { mentes = db.CreateBackup(ok); }
        catch (Exception ex)
        {
            return Results.Json(new { success = false, error = $"Nem sikerült biztonsági mentést készíteni, a művelet NEM indult el. ({ex.Message})" }, statusCode: 500);
        }
        try { return muvelet(Path.GetFileName(mentes)); }
        catch (Exception ex)
        {
            // A tranzakció miatt ilyenkor semmi nem változott; a mentés ettől függetlenül megvan.
            return Results.Json(new { success = false, error = $"Hiba történt, semmi nem módosult. Mentés: {Path.GetFileName(mentes)} ({ex.Message})" }, statusCode: 500);
        }
    }
}

// Végrehajtás: a PromoteEmails listában szereplők évfolyama nő eggyel, a ClassConfirmEmails
// listában szereplőknek (léptetve vagy sem – pl. évismétlők is) a következő belépéskor
// meg kell erősíteniük az új osztályukat/csoportjukat/szakmájukat.
app.MapPost("/api/admin/evfolyam-leptetes/apply", (HttpContext ctx, EvfolyamLeptetesApplyRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    var (_, tokenIdentity, _) = InspectAuthContext(ctx);
    return Mentessel(db, "leptetes", mentes =>
    {
        var e = db.ApplyEvfolyamLeptetes(req.PromoteEmails ?? new(), req.ClassConfirmEmails ?? new(), tokenIdentity);
        return Results.Ok(new { success = true, updated = e.Leptetve, kihagyva = e.Kihagyva, megerositendo = e.Megerositendo, batchId = e.BatchId, mentes });
    });
});

// A legutóbbi, még vissza nem vont léptetés adatai (a visszavonás gombhoz).
app.MapGet("/api/admin/evfolyam-leptetes/utolso", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    var info = db.GetUtolsoLeptetes();
    return info == null ? Results.NoContent() : Results.Ok(info);
});

// A legutóbbi léptetés visszavonása (a BatchId-nek egyeznie kell a legutóbbival – véletlen
// régebbi visszavonás ellen).
app.MapPost("/api/admin/evfolyam-leptetes/visszavonas", (HttpContext ctx, EvfolyamVisszavonasRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    var utolso = db.GetUtolsoLeptetes();
    if (utolso == null || utolso.BatchId != req.BatchId)
        return Results.Json(new { success = false, error = "Ez már nem a legutóbbi léptetés, vagy már vissza lett vonva. Töltsd újra az ablakot." }, statusCode: 409);
    return Mentessel(db, "visszavonas", mentes =>
    {
        var e = db.UndoUtolsoLeptetes(req.BatchId);
        return e == null
            ? Results.Json(new { success = false, error = "Nincs visszavonható léptetés." }, statusCode: 409)
            : Results.Ok(new { success = true, visszaallitva = e.Visszaallitva, kihagyva = e.Kihagyva, mentes });
    });
});

// Végzősök törlése: a kijelölt 13. / 2/14. évfolyamos tanulók fiókja és minden adata törlődik.
// Ha felnőttképzésre visszajönnek, újra regisztrálnak (1/13).
app.MapPost("/api/admin/vegzosok-torlese", (HttpContext ctx, VegzosokTorleseRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    var (_, tokenIdentity, _) = InspectAuthContext(ctx);
    return Mentessel(db, "vegzos_torles", mentes =>
    {
        var deleted = db.DeleteVegzosok(req.Emails ?? new(), tokenIdentity);
        return Results.Ok(new { success = true, deleted, mentes });
    });
});

// Teljes adatbázis-mentés letöltése (offline másolat a tanár gépére, tanévváltás előtt ajánlott).
app.MapGet("/api/admin/mentes-letoltes", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    string mentes;
    lock (tanevvaltasLock) { mentes = db.CreateBackup("letoltes"); }
    return Results.File(File.ReadAllBytes(mentes), "application/octet-stream", Path.GetFileName(mentes));
});

// Félévi szakmaválasztás indítása (1/13.: az első félév végi ágazati alapvizsga után).
app.MapPost("/api/admin/szakmavalasztas-inditas", (HttpContext ctx, SzakmavalasztasInditasRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    if (req.Evfolyam != "1/13")
        return Results.BadRequest(new { success = false, error = "Csak az 1/13. évfolyamra indítható." });
    return Results.Ok(new { success = true, erintett = db.SzakmavalasztasInditas(req.Evfolyam) });
});

// Teszt Elek évfolyamának beállítása – a tanár bármelyik évfolyam diáknézetét kipróbálhatja.
app.MapPost("/api/admin/teszt-elek/evfolyam", (HttpContext ctx, TesztElekEvfolyamRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    return db.SetTesztElekEvfolyam(req.Evfolyam)
        ? Results.Ok(new { success = true, evfolyam = req.Evfolyam })
        : Results.BadRequest(new { success = false, error = "Ismeretlen évfolyam." });
});

// Felhasználó jelszavának visszaállítása admin/oktató által
app.MapPost("/api/users/reset-password", (HttpContext ctx, ResetPasswordRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    if (req.NewPassword.Length < 6)
        return Results.BadRequest(new { error = "A jelszó legalább 6 karakter legyen!" });
    var hash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
    var ok = db.ResetUserPassword(req.Email, hash);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound(new { error = "Felhasználó nem található" });
});

// Fiók törlése (saját magát törli, jelszó megerősítéssel)
app.MapPost("/api/auth/delete-account", (HttpContext ctx, DeleteAccountRequest req, Database db) =>
{
    var email = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(email))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (valid && !tokenIdentity.Equals(email, StringComparison.OrdinalIgnoreCase))
        return NincsJog();

    var user = db.GetUserByEmail(email);
    if (user == null || !BCrypt.Net.BCrypt.Verify(req.Jelszo, user.PasswordHash))
        return Results.Unauthorized();

    var deleted = db.DeleteUser(email);
    return deleted ? Results.Ok(new { success = true }) : Results.NotFound();
})
.RequireRateLimiting("auth");

// Admin jelszó csere
app.MapPost("/api/auth/change-password", (HttpContext ctx,
    ChangePasswordRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(req.NewPassword) || req.NewPassword.Length < 6)
        return Results.BadRequest(new { error = "Az új jelszó legalább 6 karakter legyen" });

    var hash = db.GetPasswordHash(req.Username);
    if (hash == null || !BCrypt.Net.BCrypt.Verify(req.OldPassword, hash))
        return Results.BadRequest(new { error = "Hibás jelszó" });
    db.UpsertTeacher(req.Username, BCrypt.Net.BCrypt.HashPassword(req.NewPassword));
    return Results.Ok(new { success = true });
})
.RequireRateLimiting("auth");

// ── Task Sets ─────────────────────────────────────────────────────────────

// Feladatsorok listája (oktató/admin)
app.MapGet("/api/tasksets", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetTaskSets());
});

// Aktív feladatsor lekérése típus szerint (mindenki – a diák oldal használja)
// ?tipus=gyakorlo | live | vizsga  (alapértelmezett: vizsga)
app.MapGet("/api/tasksets/aktiv", (HttpContext ctx, Database db) =>
{
    var tipus = ctx.Request.Query["tipus"].FirstOrDefault() ?? "vizsga";
    var ts = db.GetActiveTaskSet(tipus);
    return ts != null ? Results.Ok(ts) : Results.NotFound();
});

// Egy feladatsor lekérése (oktató/admin)
app.MapGet("/api/tasksets/{id:int}", (HttpContext ctx, int id, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var ts = db.GetTaskSet(id);
    return ts != null ? Results.Ok(ts) : Results.NotFound();
});

// Feladatsor létrehozása (oktató/admin)
app.MapPost("/api/tasksets", (HttpContext ctx, TaskSetRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(req.Nev))
        return Results.BadRequest(new { error = "A feladatsor neve kötelező!" });
    var id = db.SaveTaskSet(req);
    return Results.Ok(new { success = true, id });
});

// Aktívvá tétel (oktató/admin)
app.MapPatch("/api/tasksets/{id:int}/aktiv", (HttpContext ctx, int id, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var ok = db.SetActiveTaskSet(id);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Törlés (oktató/admin)
app.MapDelete("/api/tasksets/{id:int}", (HttpContext ctx, int id, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var ok = db.DeleteTaskSet(id);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// ── Progress / Gamification ────────────────────────────────────────────────

// Gyakorlás eredményének mentése
app.MapPost("/api/progress", (HttpContext ctx, ProgressRequest req, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);

    var reqEmail = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(reqEmail))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });
    if (valid && !IsSelfOrPrivileged(tokenIdentity, tokenRole, reqEmail))
        return NincsJog();

    if (req.MaxPont <= 0 || req.Pont < 0 || req.Pont > req.MaxPont)
        return Results.BadRequest(new { error = "Érvénytelen adat" });

    var targy = (req.Targy ?? "").Trim().ToLowerInvariant();
    if (targy is not ("web" or "python"))
        return Results.BadRequest(new { error = "Érvénytelen tantárgy" });

    var normalizedReq = req with
    {
        Email = reqEmail,
        Targy = targy,
        Mode = string.IsNullOrWhiteSpace(req.Mode) ? "gyakorlo" : req.Mode.Trim().ToLowerInvariant()
    };

    var mentve = db.SaveProgress(normalizedReq);   // WEB: a gyengébb újrabeadás nem ír (mentve = false)
    return Results.Ok(new { success = true, mentve });
});

// Saját haladás lekérése (saját token szükséges, vagy oktató)
app.MapGet("/api/progress/{email}", (string email, HttpContext ctx, Database db) =>
{
    var decoded = NormalizeSchoolEmail(Uri.UnescapeDataString(email));
    if (string.IsNullOrEmpty(decoded))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    // Oktató mindent láthat, diák csak a sajátját
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (!IsSelfOrPrivileged(tokenIdentity, tokenRole, decoded))
        return NincsJog();

    var progress = db.GetStudentProgress(decoded);
    return Results.Ok(progress);
});

// Összes tanuló összesítése (csak oktató/admin)
app.MapGet("/api/progress", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetAllProgressSummary());
});

// Leaderboard (oktató)
app.MapGet("/api/leaderboard", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var osztaly = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport = ctx.Request.Query["csoport"].FirstOrDefault();
    var mode    = ctx.Request.Query["mode"].FirstOrDefault();
    return Results.Ok(db.GetLeaderboard(osztaly, csoport, mode));
});

// Követelmény teljesítési statisztika (admin)
app.MapGet("/api/completion-stats", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetCompletionStats());
});

// ── Ágazati feladat rangsor (tanuló saját + szűrt) ─────────────────────────
// Visszaadja: feladatonként hány fő oldotta meg max ponttal + a kérelmező rangja
app.MapGet("/api/leaderboard/agazati", (HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email    = NormalizeSchoolEmail(identity);
    var osztaly  = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport  = ctx.Request.Query["csoport"].FirstOrDefault();
    var evfolyam = ctx.Request.Query["evfolyam"].FirstOrDefault();
    return Results.Ok(db.GetAgazatiLeaderboard(email, osztaly, csoport, evfolyam));
});

// Streak / összesített rangsor (bejelentkezett tanuló is láthatja)
app.MapGet("/api/leaderboard/streak", (HttpContext ctx, Database db) =>
{
    var (valid, _, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var osztaly  = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport  = ctx.Request.Query["csoport"].FirstOrDefault();
    var evfolyam = ctx.Request.Query["evfolyam"].FirstOrDefault();
    return Results.Ok(db.GetStreakLeaderboard(osztaly, csoport, evfolyam));
});

// Kódpárbaj rangsor
app.MapGet("/api/leaderboard/duel", (HttpContext ctx, Database db) =>
{
    var (valid, _, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var osztaly  = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport  = ctx.Request.Query["csoport"].FirstOrDefault();
    var evfolyam = ctx.Request.Query["evfolyam"].FirstOrDefault();
    return Results.Ok(db.GetDuelLeaderboard(osztaly, csoport, evfolyam));
});

// Saját rang lekérése (tanuló, nyilvános)
app.MapGet("/api/leaderboard/rank/{email}", (string email, Database db) =>
{
    var decoded = NormalizeSchoolEmail(Uri.UnescapeDataString(email));
    if (string.IsNullOrEmpty(decoded))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    return Results.Ok(db.GetStudentRank(decoded));
});

// Tanuló állapot lekérése / mentése (saját token vagy oktató szükséges)
app.MapGet("/api/user-state/{email}/{key}", (string email, string key, HttpContext ctx, Database db) =>
{
    var decoded = NormalizeSchoolEmail(Uri.UnescapeDataString(email));
    if (string.IsNullOrEmpty(decoded))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (!IsSelfOrPrivileged(tokenIdentity, tokenRole, decoded))
        return NincsJog();

    var value = db.GetUserState(decoded, key);
    return Results.Ok(new { value });
});

app.MapPut("/api/user-state/{email}/{key}", async (string email, string key, HttpContext ctx, Database db) =>
{
    var decoded = NormalizeSchoolEmail(Uri.UnescapeDataString(email));
    if (string.IsNullOrEmpty(decoded))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (!IsSelfOrPrivileged(tokenIdentity, tokenRole, decoded))
        return NincsJog();

    using var reader = new StreamReader(ctx.Request.Body);
    var body = await reader.ReadToEndAsync();
    var doc = JsonDocument.Parse(body);
    var value = doc.RootElement.GetProperty("value").GetString() ?? "";
    db.SetUserState(decoded, key, value);
    return Results.Ok(new { success = true });
});

// Saját jelszó módosítása (tanuló – ideiglenes jelszó után kötelező)
app.MapPost("/api/auth/change-own-password", (HttpContext ctx, ChangeOwnPasswordRequest req, Database db) =>
{
    var email = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(email))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (valid && !tokenIdentity.Equals(email, StringComparison.OrdinalIgnoreCase))
        return NincsJog();

    var user = db.GetUserByEmail(email);
    if (user == null || !BCrypt.Net.BCrypt.Verify(req.OldPassword, user.PasswordHash))
        return Results.Unauthorized();
    if (req.NewPassword.Length < 6)
        return Results.BadRequest(new { error = "A jelszó legalább 6 karakter legyen!" });
    var hash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
    db.UpdatePassword(email, hash);
    return Results.Ok(new { success = true });
})
.RequireRateLimiting("auth");

// Saját osztály/csoport/szakma megerősítése (tanuló – tanévváltás után, ha ágazati
// vizsga alapján új osztályba/szakmára került, needsClassConfirm=true a bejelentkezéskor)
app.MapPost("/api/auth/update-own-class", (HttpContext ctx, UpdateOwnClassRequest req, Database db) =>
{
    var email = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(email))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (!IsSelfOrPrivileged(tokenIdentity, tokenRole, email)) return NincsJog();
    // A tanuló csak a tanévváltás utáni kötelező megerősítésnél (needsClassConfirm) írhatja át a saját osztályát/csoportját –
    // máskor így más csoport számonkérését is megkaphatná (E312 QA). Utána a módosítás az adminé.
    var sajatAdat = db.GetUserByEmail(email);
    if (sajatAdat == null) return Results.NotFound(new { error = "Felhasználó nem található" });
    if (!IsPrivilegedRole(tokenRole) && !sajatAdat.NeedsClassConfirm)
        return Results.Json(new { error = "Az osztályodat és a csoportodat már megerősítetted. Ha mégis változott, szólj a tanárodnak." }, statusCode: 403);

    if (string.IsNullOrWhiteSpace(req.Osztaly) || string.IsNullOrWhiteSpace(req.Csoport))
        return Results.BadRequest(new { error = "Az osztály és a csoport megadása kötelező!" });

    var szakma = string.IsNullOrWhiteSpace(req.Szakma) ? null : req.Szakma.Trim();
    var sajatEvfolyam = sajatAdat.Evfolyam;
    if (szakma != null && !Database.SzakmakEvfolyamra(sajatEvfolyam).Contains(szakma))
        return Results.BadRequest(new { error = "Ezen az évfolyamon ez a szakma nem választható!" });
    if (szakma == null && Database.SzakmaKotelezoMegerositesnel(sajatEvfolyam))
        return Results.BadRequest(new { error = "A szakma kiválasztása kötelező!" });

    var csoport = req.Csoport.Trim();
    if (csoport == "nincs" || Database.NincsCsoportEvfolyam(sajatEvfolyam)) csoport = null;
    if (!ErvenyesOsztaly(req.Osztaly.Trim()) || !ErvenyesCsoport(csoport))
        return Results.BadRequest(new { error = "Érvénytelen osztály vagy csoport." });
    var tanuloiKeres = !IsPrivilegedRole(tokenRole);
    var ok = db.UpdateOwnClass(email, req.Osztaly.Trim(), csoport, szakma, csakMegerositesnel: tanuloiKeres);
    if (!ok && tanuloiKeres)   // közben egy másik kérés már megerősítette
        return Results.Json(new { error = "Az osztályodat és a csoportodat már megerősítetted. Ha mégis változott, szólj a tanárodnak." }, statusCode: 403);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound(new { error = "Felhasználó nem található" });
});

// ── Feedback / Task Ratings ────────────────────────────────────────────────

// Visszajelzés mentése
app.MapPost("/api/feedback", (HttpContext ctx, FeedbackRequest req, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);

    var reqEmail = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrWhiteSpace(reqEmail) || string.IsNullOrWhiteSpace(req.FeladatNev))
        return Results.BadRequest(new { error = "Hiányzó adat" });
    if (valid && !IsSelfOrPrivileged(tokenIdentity, tokenRole, reqEmail))
        return NincsJog();

    if (req.Tipus != "vote" && req.Tipus != "reaction" && req.Tipus != "practice_vote")
        return Results.BadRequest(new { error = "Érvénytelen tipus (vote, reaction vagy practice_vote)" });

    if (req.Ertek < 0 || req.Ertek > 5)
        return Results.BadRequest(new { error = "Érvénytelen érték" });

    db.SaveRating(reqEmail, req.FeladatNev.Trim(), req.Tipus, req.Ertek);
    return Results.Ok(new { success = true });
});

// Visszajelzés statisztikák (csak oktató)
app.MapGet("/api/feedback/stats", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetRatingStats());
});

// Saját visszajelzések lekérése (email a tokenből jön, nem query paramból)
app.MapGet("/api/feedback/my", (HttpContext ctx, Database db) =>
{
    var (valid, emailPart, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(emailPart);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    var list = db.GetMyRatings(email);
    return Results.Ok(list.Select(x => new { feladatNev = x.FeladatNev, tipus = x.Tipus, ertek = x.Ertek }));
});

// ── Ötlet Láda ────────────────────────────────────────────────────────────

// Ötlet beküldése (bárki, email kötelező)
app.MapPost("/api/otlet", (IdeaRequest req, Database db) =>
{
    if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Nev) || string.IsNullOrWhiteSpace(req.Szoveg))
        return Results.BadRequest(new { error = "Hiányzó adat (email, nev, szoveg kötelező)" });
    // Képméret limit: ~1.5 MB base64
    if (req.KepBase64 != null && req.KepBase64.Length > 2_000_000)
        return Results.BadRequest(new { error = "A kép túl nagy (max ~1.5 MB)" });
    var id = db.SaveIdea(req.Email, req.Nev, req.Osztaly, req.Szoveg, req.KepBase64, req.Tipus ?? "otlet");
    return Results.Ok(new { success = true, id });
});

// Összes ötlet listázása (csak oktató)
app.MapGet("/api/otlet", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetIdeas());
});

// Kép lekérése (csak oktató)
app.MapGet("/api/otlet/{id}/kep", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var kep = db.GetIdeaKep(id);
    if (kep == null) return Results.NotFound();
    return Results.Ok(new { kepBase64 = kep });
});

// Ötlet státusz frissítése (csak oktató)
app.MapPatch("/api/otlet/{id}", (int id, IdeaUpdateRequest req, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var valid = new[] { "uj", "olvasott", "megvalasult" };
    if (!valid.Contains(req.Statusz)) return Results.BadRequest(new { error = "Érvénytelen státusz" });
    var ok = db.UpdateIdea(id, req.Statusz, req.AdminValasz, req.MegvalositvaSzoveg);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Ötlet törlése (csak oktató)
app.MapDelete("/api/otlet/{id}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    db.DeleteIdea(id);
    return Results.Ok(new { success = true });
});

// Nyilvános megvalósult ötletek (mindenki láthatja)
app.MapGet("/api/otlet/public", (Database db) =>
    Results.Ok(db.GetPublicIdeas())
);

// Saját ötletek lekérése (bejelentkezett felhasználó)
app.MapGet("/api/otlet/my", (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(db.GetMyIdeas(email));
});

// ── Tesztelők ─────────────────────────────────────────────────────────────

// Tesztelők listája (csak oktató)
app.MapGet("/api/tesztelok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetTesztelők());
});

// Tesztelő hozzáadása (csak oktató)
app.MapPost("/api/tesztelok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var body = reader.ReadToEndAsync().Result;
    var email = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(body)
        .GetProperty("email").GetString() ?? "";
    if (string.IsNullOrWhiteSpace(email)) return Results.BadRequest(new { error = "email kötelező" });
    db.AddTesztelő(email);
    db.SaveTeszteloiUzenet("Üdvözlünk a tesztelők között! Köszönjük, hogy segítesz a rendszer fejlesztésében. Ha hibát találsz, kattints a Kandó logóra (bármelyik oldalon), és küldd be a hibajelentést.", email);
    return Results.Ok(new { success = true });
});

// Tesztelő eltávolítása (csak oktató)
app.MapDelete("/api/tesztelok/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    db.RemoveTesztelő(email);
    return Results.Ok(new { success = true });
});

// Tesztelő ellenőrzése (bárki, portal-on badge-hez)
app.MapGet("/api/tesztelok/check", (HttpContext ctx, string email, Database db) =>
{
    var target = NormalizeSchoolEmail(email);
    if (string.IsNullOrEmpty(target))
    {
        var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
        if (valid) target = NormalizeSchoolEmail(tokenIdentity);
    }
    if (string.IsNullOrEmpty(target)) return Results.BadRequest(new { error = "email kötelező" });

    var isT = db.IsTesztelő(target);
    // A tanévenkénti "maradsz-e tesztelő?" kérdés csak a saját fiókra derül ki
    var (tv, tid, _) = InspectAuthContext(ctx);
    var sajat = tv && NormalizeSchoolEmail(tid) == target;
    return Results.Ok(new { isTesztelő = isT, megerositendo = isT && sajat && db.TesztelőMegerositendo(target) });
});

// Tanévenkénti nyilatkozat: marad tesztelő az új tanévben, vagy lemond róla (tesztelő, token kell)
app.MapPost("/api/tesztelok/megerosites", async (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email) || !db.IsTesztelő(email)) return Results.BadRequest(new { error = "Nem vagy tesztelő." });
    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var json = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(await reader.ReadToEndAsync());
    var marad = json.TryGetProperty("marad", out var m) && m.ValueKind == System.Text.Json.JsonValueKind.True;
    if (marad) db.MegerositTesztelő(email); else db.RemoveTesztelő(email);
    return Results.Ok(new { success = true, marad });
});

// Az új tanévre még nem nyilatkozott tesztelők (csak oktató)
app.MapGet("/api/tesztelok/megerositendok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetMegerositendoTesztelők());
});

// Tesztelő jelentkezés (tanuló, token kell)
app.MapPost("/api/tesztelok/jelentes", async (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();

    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var body = await reader.ReadToEndAsync();
    var json = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(body);
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrWhiteSpace(email)) return Results.BadRequest(new { error = "email hiányzik" });
    if (db.IsTesztelő(email)) return Results.BadRequest(new { error = "Már tesztelő vagy." });
    string? nev = json.TryGetProperty("nev", out var np) ? np.GetString() : null;
    string? osztaly = json.TryGetProperty("osztaly", out var op) ? op.GetString() : null;
    db.SaveTeszteloiKervenyt(email, nev ?? "", osztaly);
    return Results.Ok(new { success = true });
});

// Tesztelő kérvények listája (csak oktató)
app.MapGet("/api/tesztelok/kervenyok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetTeszteloiKervenyok());
});

// Tesztelő kérvény törlése (elutasítás, csak oktató)
app.MapDelete("/api/tesztelok/kervenyok/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    db.DeleteTeszteloiKervenyt(email);
    return Results.Ok(new { success = true });
});

// ── Tesztelői üzenetek ────────────────────────────────────────────────────

// Üzenet küldése tesztelőknek (csak oktató)
app.MapPost("/api/teszteloi-uzenetek", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var body = reader.ReadToEndAsync().Result;
    var json = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(body);
    var szoveg = json.GetProperty("szoveg").GetString() ?? "";
    if (string.IsNullOrWhiteSpace(szoveg)) return Results.BadRequest(new { error = "szoveg kötelező" });
    string? recipient = null;
    if (json.TryGetProperty("recipient_email", out var rProp)) recipient = rProp.GetString();
    var id = db.SaveTeszteloiUzenet(szoveg, string.IsNullOrWhiteSpace(recipient) ? null : recipient);
    return Results.Ok(new { success = true, id });
});

// Tesztelői üzenetek lekérése (csak tesztelő, token alapján)
app.MapGet("/api/teszteloi-uzenetek/my", (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    if (!db.IsTesztelő(email)) return Results.Unauthorized();
    return Results.Ok(db.GetTeszteloiUzenetek(email));
});

// Küldött üzenetek listája olvasottsági statisztikával (csak oktató)
app.MapGet("/api/teszteloi-uzenetek/admin", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetTeszteloiUzenetekAdmin());
});

// Üzenet olvasottnak jelölése
app.MapPost("/api/teszteloi-uzenetek/{id}/olvas", (int id, HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    db.MarkTeszteloiUzenetOlvasott(id, email);
    return Results.Ok(new { success = true });
});

// ── Feladatkészítők ───────────────────────────────────────────────────────

// Automatikus csatlakozás (bármely bejelentkezett tanuló)
app.MapPost("/api/feladatkeszito/join", (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    db.AddFeladatkeszito(email);
    return Results.Ok(new { success = true });
});

// Státusz ellenőrzés
app.MapGet("/api/feladatkeszito/check", (HttpContext ctx, string email, Database db) =>
{
    var target = NormalizeSchoolEmail(email);
    if (string.IsNullOrEmpty(target))
    {
        var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
        if (valid) target = NormalizeSchoolEmail(tokenIdentity);
    }
    if (string.IsNullOrEmpty(target)) return Results.BadRequest(new { error = "email kötelező" });

    return Results.Ok(new { isFeladatkeszito = db.IsFeladatkeszito(target) });
});

// Lista (csak oktató)
app.MapGet("/api/feladatkeszitok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetFeladatkeszitok());
});

// Eltávolítás (csak oktató)
app.MapDelete("/api/feladatkeszitok/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    db.RemoveFeladatkeszito(email);
    return Results.Ok(new { success = true });
});

// Feladat javaslat beküldése (csak feladatkészítő)
app.MapPost("/api/feladat-javaslatok", (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    if (!db.IsFeladatkeszito(email)) return NincsJog();
    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var body = reader.ReadToEndAsync().Result;
    var req = System.Text.Json.JsonSerializer.Deserialize<FeladatJavaslatRequest>(body,
        new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
    if (req == null || string.IsNullOrWhiteSpace(req.Cim) || string.IsNullOrWhiteSpace(req.Szoveg))
        return Results.BadRequest(new { error = "Cím és szöveg kötelező" });

    var normalizedReq = req with { Email = email };
    var id = db.SaveFeladatJavaslat(normalizedReq);
    return Results.Ok(new { success = true, id });
});

// Javaslatok listája (csak oktató)
app.MapGet("/api/feladat-javaslatok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetFeladatJavaslatok());
});

// Javaslat frissítése (csak oktató)
app.MapPut("/api/feladat-javaslatok/{id}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var body = reader.ReadToEndAsync().Result;
    var req = System.Text.Json.JsonSerializer.Deserialize<FeladatJavaslatUpdateRequest>(body,
        new System.Text.Json.JsonSerializerOptions { PropertyNameCaseInsensitive = true });
    if (req == null) return Results.BadRequest(new { error = "Hibás kérés" });
    db.UpdateFeladatJavaslat(id, req);
    return Results.Ok(new { success = true });
});

// Statisztika (csak oktató)
app.MapGet("/api/feladat-javaslatok/stats", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetFeladatKeszitokStats());
});

// Megvalósult ötlet mentése a portálra (csak oktató, feladat javaslat megvalósításakor)
app.MapPost("/api/megvalasult", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    using var reader = new System.IO.StreamReader(ctx.Request.Body);
    var body = reader.ReadToEndAsync().Result;
    var json = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(body);
    var nev    = json.TryGetProperty("nev",    out var n) ? n.GetString() ?? "" : "";
    var osztaly= json.TryGetProperty("osztaly",out var o) ? o.GetString() : null;
    var szoveg = json.TryGetProperty("szoveg", out var s) ? s.GetString() ?? "" : "";
    if (string.IsNullOrWhiteSpace(szoveg)) return Results.BadRequest(new { error = "szoveg kötelező" });
    db.SaveMegvalasultOtlet(nev, osztaly, szoveg);
    return Results.Ok(new { success = true });
});

// ── Session tracking ──────────────────────────────────────────────────────

// Session indítása (oldal betöltésekor)
app.MapPost("/api/session/start", (HttpContext ctx, SessionStartRequest req, Database db) =>
{
    if (string.IsNullOrWhiteSpace(req.Page))
        return Results.BadRequest(new { error = "page kötelező" });

    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    var requestedEmail = NormalizeSchoolEmail(req.Email);
    string sessionEmail;
    if (valid)
    {
        var tokenEmail = NormalizeSchoolEmail(tokenIdentity);
        if (string.IsNullOrEmpty(tokenEmail) && !IsPrivilegedRole(tokenRole))
            return Results.Unauthorized();

        if (!IsPrivilegedRole(tokenRole) && !tokenEmail.Equals(requestedEmail, StringComparison.OrdinalIgnoreCase))
            return NincsJog();

        sessionEmail = IsPrivilegedRole(tokenRole)
            ? (string.IsNullOrEmpty(requestedEmail) ? tokenEmail : requestedEmail)
            : tokenEmail;
    }
    else
    {
        sessionEmail = requestedEmail;
    }

    if (string.IsNullOrEmpty(sessionEmail))
        return Results.BadRequest(new { error = "email és page kötelező" });

    var validPages = new[] { "portal", "practice", "web", "python", "py-basics", "py-practice", "py-pro" };
    var page = validPages.Contains(req.Page) ? req.Page : "portal";
    var id = db.StartSession(sessionEmail, page);
    return Results.Ok(new { sessionId = id });
});

// Heartbeat (30 másodpercenként)
app.MapPost("/api/session/heartbeat", (HttpContext ctx, HeartbeatRequest req, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (valid)
    {
        var email = NormalizeSchoolEmail(tokenIdentity);
        if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
        var ok = db.UpdateHeartbeat(req.SessionId, email);
        return ok ? Results.Ok(new { ok = true }) : Results.NotFound(new { error = "Session nem található" });
    }
    db.UpdateHeartbeat(req.SessionId);
    return Results.Ok(new { ok = true });
});

// Session lezárása (tab bezárásakor)
app.MapPost("/api/session/end", (HttpContext ctx, SessionEndRequest req, Database db) =>
{
    var (valid, tokenIdentity, _) = InspectAuthContext(ctx);
    if (valid)
    {
        var email = NormalizeSchoolEmail(tokenIdentity);
        if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
        var ok = db.EndSession(req.SessionId, email);
        return ok ? Results.Ok(new { ok = true }) : Results.NotFound(new { error = "Session nem található" });
    }
    db.EndSession(req.SessionId);
    return Results.Ok(new { ok = true });
});

// Tanuló session statisztikái (bejelentkezett felhasználó)
app.MapGet("/api/session/stats/{email}", (string email, HttpContext ctx, Database db) =>
{
    var requested = NormalizeSchoolEmail(email);
    if (string.IsNullOrEmpty(requested))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });

    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    // Tanuló csak saját adatait láthatja, oktató bárkit
    if (!IsSelfOrPrivileged(tokenIdentity, tokenRole, requested))
        return NincsJog();

    var stats = db.GetSessionStats(requested);
    return Results.Ok(stats);
});

// Összes tanuló session statisztikája (csak oktató)
app.MapGet("/api/session/all", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetAllSessionStats());
});

// Jelszó visszaállítási kérelem beküldése (nyilvános – tanuló küldi)
// A név/osztály a névjegyzékből jön, nem a kérésből (a beküldött szöveg az admin felületen
// jelenik meg). Nem létező fióknál is sikert adunk vissza, hogy ne lehessen fiókokat kipuhatolni.
app.MapPost("/api/password-reset-request", (PasswordResetRequestInput req, Database db) =>
{
    var email = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(email))
        return Results.BadRequest(new { error = "Érvénytelen email cím" });
    var user = db.GetUserByEmail(email);
    if (user != null)
    {
        var nev = $"{user.Vezeteknev} {user.Keresztnev}";
        var osztaly = string.Join(".", new[] { user.Evfolyam, user.Osztaly }.Where(x => !string.IsNullOrEmpty(x)));
        db.SavePasswordResetRequest(email, nev, osztaly, user.Csoport);
        // E-mail értesítés a tanárnak (háttérben; ha nincs beállítva, nem csinál semmit)
        EmailErtesito.JelszoKeresErtesites(app.Configuration, email, nev, osztaly, user.Csoport);
    }
    return Results.Ok(new { success = true });
}).RequireRateLimiting("auth");

// E-mail értesítés próbája (csak oktató): próbalevelet küld az ERTESITES_EMAIL címre
app.MapPost("/api/admin/email-proba", async (HttpContext ctx) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    var (ok, uzenet) = await EmailErtesito.Probalevel(app.Configuration);
    return ok ? Results.Ok(new { success = true, uzenet }) : Results.BadRequest(new { error = uzenet });
}).RequireRateLimiting("auth");

// Jelszó visszaállítási kérelmek listája (csak admin)
app.MapGet("/api/password-reset-requests", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    return Results.Ok(db.GetPasswordResetRequests());
});

// Jelszó visszaállítási kérelem törlése (csak admin)
app.MapDelete("/api/password-reset-request/{id}", (HttpContext ctx, int id, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog(); // csak admin (Réka)
    db.DeletePasswordResetRequest(id);
    return Results.Ok(new { success = true });
});

// Önkiszolgáló (kódos) jelszó-visszaállítás: LEÁLLÍTVA (2026-09-23, biztonsági hiba).
// A kódot a szerver a böngészőnek adta vissza (az EmailJS onnan küldte), így bárki átállíthatta
// bármely fiók jelszavát. Újraindítás csak szerveroldali email-küldéssel, ahol a kód soha nem
// kerül a válaszba. Addig: "kérés a tanárnak" (/api/password-reset-request) + admin visszaállítás.
app.MapPost("/api/auth/generate-reset-code", () =>
    Results.Json(new { success = false, error = "Az önkiszolgáló jelszó-visszaállítás szünetel. Küldj kérést a tanárodnak!" }, statusCode: 410));

app.MapPost("/api/auth/reset-password-code", () =>
    Results.Json(new { success = false, error = "Az önkiszolgáló jelszó-visszaállítás szünetel. Küldj kérést a tanárodnak!" }, statusCode: 410));

// ── Quiz eredmények ────────────────────────────────────────────────────────

// Kvíz eredmény mentése (diák küldi)
app.MapPost("/api/quiz-result", (HttpContext ctx, QuizResultRequest req, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    var tokenEmail = valid ? NormalizeSchoolEmail(tokenIdentity) : "";
    string? normalizedEmail = string.IsNullOrWhiteSpace(req.Email) ? null : req.Email.Trim().ToLowerInvariant();

    if (valid && !IsPrivilegedRole(tokenRole))
    {
        if (!string.IsNullOrEmpty(tokenEmail))
        {
            var reqEmail = NormalizeSchoolEmail(req.Email);
            if (!string.IsNullOrEmpty(reqEmail) && !reqEmail.Equals(tokenEmail, StringComparison.OrdinalIgnoreCase))
                return NincsJog();
            normalizedEmail = tokenEmail;
        }
    }
    else if (valid && IsPrivilegedRole(tokenRole))
    {
        var reqEmail = NormalizeSchoolEmail(req.Email);
        if (!string.IsNullOrEmpty(reqEmail))
            normalizedEmail = reqEmail;
    }

    if (req.MaxPont <= 0 || req.Pont < 0 || req.Pont > req.MaxPont)
        return Results.BadRequest(new { error = "Érvénytelen pont adatok" });

    if (string.IsNullOrWhiteSpace(req.Tipus))
        return Results.BadRequest(new { error = "A típus kötelező" });

    var normalized = req with
    {
        Email = normalizedEmail,
        Szazalek = (int)Math.Round(req.Pont * 100.0 / req.MaxPont)
    };

    var id = db.SaveQuizResult(normalized);
    return Results.Ok(new { success = true, id });
});

// Kvíz eredmények lekérése (csak oktató)
app.MapGet("/api/quiz-results", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var tipus = ctx.Request.Query["tipus"].FirstOrDefault();
    var list = db.GetQuizResults(string.IsNullOrEmpty(tipus) ? null : tipus);
    return Results.Ok(list);
});


// Per-student quiz results (oktató)
app.MapGet("/api/quiz-results/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var decoded = Uri.UnescapeDataString(email);
    return Results.Ok(db.GetStudentQuizResults(decoded));
});

// Saját quiz eredmények (tanuló – saját token alapján)
app.MapGet("/api/my-quiz-results", (HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(db.GetStudentQuizResults(email));
});

// Per-student progress detail items (saját tanuló + oktató)
app.MapGet("/api/progress/{email}/items", (string email, HttpContext ctx, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var decoded = Uri.UnescapeDataString(email);
    if (!IsSelfOrPrivileged(identity, role, NormalizeSchoolEmail(decoded)))
        return NincsJog();
    return Results.Ok(db.GetStudentProgressItems(decoded));
});

// ── Számonkérés ──────────────────────────────────────────────────────────────

string GetOktatoEmail(HttpContext ctx)
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    return valid && IsPrivilegedRole(role) ? identity : "";
}

// Számonkérés létrehozása (oktató)
app.MapPost("/api/szamonkeres", (HttpContext ctx, SzamonkeresCreateRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(req.Cim)) return Results.BadRequest(new { error = "Cím kötelező" });
    var email = GetOktatoEmail(ctx);
    var id = db.SaveSzamonkeres(req, email);
    return Results.Ok(new { success = true, id });
});

// Oktató saját számonkérései
app.MapGet("/api/szamonkeres", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var email = GetOktatoEmail(ctx);
    return Results.Ok(db.GetSzamonkeresekByOktato(email));
});

// Számonkérés részletei + beadások (oktató)
app.MapGet("/api/szamonkeres/{id:int}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var sz = db.GetSzamonkeres(id);
    if (sz == null) return Results.NotFound();
    var email = GetOktatoEmail(ctx);
    if (!sz.OktatoEmail.Equals(email, StringComparison.OrdinalIgnoreCase)) return NincsJog();
    var beadasok = db.GetBeadasok(id);
    var munkak = db.GetMunkakPiszkozattal(id);
    // Megírt, de be nem adott feladatok (a tanuló automatikusan mentett munkájából)
    var beNemAdott = new List<object>();
    foreach (var m in munkak)
    {
        try
        {
            if (System.Text.Json.Nodes.JsonNode.Parse(m.Piszkozat) is System.Text.Json.Nodes.JsonObject o)
                foreach (var kv in o)
                {
                    string? kod = null; if (kv.Value is System.Text.Json.Nodes.JsonValue jv && jv.TryGetValue<string>(out var ks)) kod = ks;
                    if (string.IsNullOrWhiteSpace(kod)) continue;
                    if (beadasok.Any(b => b.FeladatId == kv.Key && b.TanuloEmail.Equals(m.TanuloEmail, StringComparison.OrdinalIgnoreCase))) continue;
                    beNemAdott.Add(new { tanuloEmail = m.TanuloEmail, tanuloNev = m.TanuloNev, osztaly = m.Osztaly, csoport = m.Csoport, feladatId = kv.Key, kod, mentveAt = m.MentveAt });
                }
        }
        catch { }
        m.Piszkozat = ""; // a munkák listájában nem kell
    }
    return Results.Ok(new { szamonkeres = sz, beadasok, munkak, beNemAdott, szunetMaxPerc = Database.SzunetMaxPerc });
});

// Számonkérés indítása (oktató → mindenki polling-gal kapja)
app.MapPost("/api/szamonkeres/{id:int}/indit", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var email = GetOktatoEmail(ctx);
    var ok = db.InditSzamonkeres(id, email);
    return ok ? Results.Ok(new { success = true }) : Results.BadRequest(new { error = "Nem sikerült indítani (már aktív vagy nem a tiéd)" });
});

// Számonkérés lezárása (oktató)
app.MapPost("/api/szamonkeres/{id:int}/lezar", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var email = GetOktatoEmail(ctx);
    var ok = db.LezarSzamonkeres(id, email);
    return ok ? Results.Ok(new { success = true }) : Results.BadRequest(new { error = "Nem sikerült lezárni" });
});

// Aktív számonkérések tanulónak
app.MapGet("/api/szamonkeres/aktiv", (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();

    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email) && !IsPrivilegedRole(tokenRole))
        return Results.Unauthorized();

    string? evfolyam;
    string? osztaly;
    string? csoport;

    if (IsPrivilegedRole(tokenRole))
    {
        evfolyam = ctx.Request.Query["evfolyam"].FirstOrDefault();
        osztaly = ctx.Request.Query["osztaly"].FirstOrDefault();
        csoport = ctx.Request.Query["csoport"].FirstOrDefault();
    }
    else
    {
        var user = db.GetUserByEmail(email);
        if (user == null) return NincsJog();
        evfolyam = user.Evfolyam;
        osztaly = user.Osztaly;
        csoport = user.Csoport;
    }

    // futo=1: csak az elindított, még időkereten belüli számonkérések (portál felugró ablaka)
    var csakFuto = ctx.Request.Query["futo"].FirstOrDefault() == "1";
    return Results.Ok(db.GetAktivSzamonkeresForStudent(email, evfolyam, osztaly, csoport, csakFuto));
});

// Tanuló beadása
app.MapPost("/api/szamonkeres/{id:int}/beadas", (int id, HttpContext ctx, BeadasCreateRequest req, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();

    if (IsPrivilegedRole(tokenRole))
        return NincsJog();

    var tokenEmail = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(tokenEmail))
        return Results.Unauthorized();

    var user = db.GetUserByEmail(tokenEmail);
    if (user == null || !string.Equals(user.Szerep, "tanulo", StringComparison.OrdinalIgnoreCase))
        return NincsJog();

    var reqEmail = NormalizeSchoolEmail(req.TanuloEmail);
    if (string.IsNullOrEmpty(reqEmail) || !reqEmail.Equals(tokenEmail, StringComparison.OrdinalIgnoreCase))
        return NincsJog();

    var sz = db.GetSzamonkeres(id);
    if (sz == null || sz.Statusz != "aktiv") return Results.BadRequest(new { error = "Nem aktív számonkérés" });

    var assigned = db.GetAktivSzamonkeresForStudent(tokenEmail, user.Evfolyam, user.Osztaly, user.Csoport)
        .Any(x => x.Id == id);
    if (!assigned) return NincsJog();

    if (db.BeadasExists(id, tokenEmail, req.FeladatId))
        return Results.Conflict(new { error = "Már beadtad ezt a feladatot" });

    var normalizedReq = req with
    {
        TanuloEmail = tokenEmail,
        TanuloNev = $"{user.Vezeteknev} {user.Keresztnev}",
        Osztaly = user.Osztaly,
        Csoport = user.Csoport,
        AutoPont = 0 // az automatikus pontot az oktatói oldal számolja, a tanuló nem küldheti
    };

    var beadasId = db.SaveBeadas(id, normalizedReq);
    return Results.Ok(new { success = true, id = beadasId });
});

// Tanuló saját beadásai egy számonkérésen
// Tanuló saját beadásai (oktató ?email= query paraméterrel más tanulóét is lekérheti)
app.MapGet("/api/szamonkeres/{id:int}/sajat", (int id, HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    string email;
    if (IsPrivilegedRole(tokenRole))
    {
        var q = ctx.Request.Query["email"].FirstOrDefault();
        email = NormalizeSchoolEmail(!string.IsNullOrEmpty(q) ? q : tokenIdentity);
    }
    else
    {
        email = NormalizeSchoolEmail(tokenIdentity);
    }
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    var sz = db.GetSzamonkeres(id);
    if (sz == null) return Results.NotFound();
    var lista = db.GetTanuloBeadasok(id, email);
    // A tanuló a pontot csak az eredmények kiadása után látja (addig az automatikus pont is rejtve)
    if (!IsPrivilegedRole(tokenRole) && sz.Statusz != "kiadva")
        foreach (var b in lista) { b.AutoPont = 0; b.ManualisPont = null; b.AutoReszletek = null; }
    return Results.Ok(lista);
});

// ── Számonkérés közben: félkész munka mentése és mosdószünet (tanuló) ──────
// Csak a saját, neki kiadott, aktív számonkérésén. Az időket a szerver méri.
(IResult? Hiba, string Email, UserRecord? User) TanuloAktivSzamonkeres(HttpContext ctx, int id, Database db)
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return (Results.Unauthorized(), "", null);
    if (IsPrivilegedRole(tokenRole)) return (NincsJog(), "", null);
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return (Results.Unauthorized(), "", null);
    var user = db.GetUserByEmail(email);
    if (user == null || !string.Equals(user.Szerep, "tanulo", StringComparison.OrdinalIgnoreCase))
        return (NincsJog(), "", null);
    var sz = db.GetSzamonkeres(id);
    if (sz == null || sz.Statusz != "aktiv")
        return (Results.BadRequest(new { error = "Nem aktív számonkérés" }), "", null);
    var assigned = db.GetAktivSzamonkeresForStudent(email, user.Evfolyam, user.Osztaly, user.Csoport).Any(x => x.Id == id);
    if (!assigned) return (NincsJog(), "", null);
    return (null, email, user);
}

object MunkaValasz(SzamonkeresMunkaItem? m) => new {
    piszkozat     = m?.Piszkozat ?? "{}",
    mentveAt      = m?.MentveAt,
    szunetel      = !string.IsNullOrEmpty(m?.SzunetKezdet),
    szunetOsszMp  = m?.SzunetOsszMp ?? 0,
    aktivSzunetMp = m?.AktivSzunetMp ?? 0,
    szunetDb      = m?.SzunetDb ?? 0,
    szunetMaxPerc = Database.SzunetMaxPerc
};

// Saját félkész munka + szünet állapota (visszatöltéshez)
app.MapGet("/api/szamonkeres/{id:int}/munka", (int id, HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (IsPrivilegedRole(tokenRole)) return Results.Ok(MunkaValasz(null));
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(MunkaValasz(db.GetMunka(id, email)));
});

// Mentés gomb (és automatikus mentés): a be nem adott feladatok kódja
app.MapPut("/api/szamonkeres/{id:int}/munka", (int id, HttpContext ctx, PiszkozatRequest req, Database db) =>
{
    var (hiba, email, user) = TanuloAktivSzamonkeres(ctx, id, db);
    if (hiba != null) return hiba;
    var p = req.Piszkozat ?? "{}";
    if (p.Length > 200_000) return Results.BadRequest(new { error = "Túl nagy a mentés" });
    try { if (System.Text.Json.Nodes.JsonNode.Parse(p) is not System.Text.Json.Nodes.JsonObject) throw new Exception(); }
    catch { return Results.BadRequest(new { error = "Hibás mentés" }); }
    var m = db.SavePiszkozat(id, email, $"{user!.Vezeteknev} {user.Keresztnev}", user.Osztaly, user.Csoport, p);
    return Results.Ok(MunkaValasz(m));
});

// Mosdószünet kezdete / vége
app.MapPost("/api/szamonkeres/{id:int}/szunet/kezd", (int id, HttpContext ctx, Database db) =>
{
    var (hiba, email, user) = TanuloAktivSzamonkeres(ctx, id, db);
    if (hiba != null) return hiba;
    var m = db.SzunetKezd(id, email, $"{user!.Vezeteknev} {user.Keresztnev}", user.Osztaly, user.Csoport);
    return Results.Ok(MunkaValasz(m));
});

app.MapPost("/api/szamonkeres/{id:int}/szunet/vege", (int id, HttpContext ctx, Database db) =>
{
    // A szünet végét lezárt számonkérésnél is engedjük, hogy a hossza rögzüljön.
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (IsPrivilegedRole(tokenRole)) return NincsJog();
    var email = NormalizeSchoolEmail(tokenIdentity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(MunkaValasz(db.SzunetVege(id, email)));
});

// Beadás manuális pontjának beállítása (oktató)
app.MapPatch("/api/szamonkeres/beadas/{beadasId:int}/pont", (int beadasId, HttpContext ctx, SetBeadasPontRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var ok = db.SetBeadasPont(beadasId, req.Pont, req.Megjegyzes);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Be nem adott, de automatikusan mentett munka beadása az oktató kérésére (lezárt számonkérésnél).
// A kódot a szerver veszi a tanuló mentéséből, az oktató nem írhatja át.
app.MapPost("/api/szamonkeres/{id:int}/piszkozat-beadas", (int id, HttpContext ctx, PiszkozatBeadasRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var sz = db.GetSzamonkeres(id);
    if (sz == null) return Results.NotFound();
    if (!sz.OktatoEmail.Equals(GetOktatoEmail(ctx), StringComparison.OrdinalIgnoreCase)) return NincsJog();
    if (sz.Statusz != "lezart") return Results.BadRequest(new { error = "Csak lezárt számonkérésnél lehet" });
    var email = NormalizeSchoolEmail(req.TanuloEmail);
    if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(req.FeladatId)) return Results.BadRequest(new { error = "Hiányzó adat" });
    var m = db.GetMunka(id, email);
    if (m == null) return Results.NotFound(new { error = "Nincs mentett munka" });
    string? kod = null;
    try
    {
        if (System.Text.Json.Nodes.JsonNode.Parse(m.Piszkozat) is System.Text.Json.Nodes.JsonObject o
            && o[req.FeladatId] is System.Text.Json.Nodes.JsonValue v && v.TryGetValue<string>(out var vs))
            kod = vs;
    }
    catch { }
    if (string.IsNullOrWhiteSpace(kod)) return Results.NotFound(new { error = "Nincs mentett kód ehhez a feladathoz" });
    if (db.BeadasExists(id, email, req.FeladatId)) return Results.Conflict(new { error = "Már be van adva" });
    var beadasId = db.SaveBeadas(id, new BeadasCreateRequest(email, m.TanuloNev, m.Osztaly, m.Csoport, req.FeladatId, kod, 0, Math.Clamp(req.MaxPont, 0, 100)));
    db.SetBeadasMegjegyzes(beadasId, "Nem adta be – mentett munkából");
    return Results.Ok(new { success = true, id = beadasId });
});

// Automatikus pont mentése (oktató böngészője számolja a feladatbank szempontjaiból, mint az ágazati alapvizsgán)
app.MapPatch("/api/szamonkeres/beadas/{beadasId:int}/autopont", (int beadasId, HttpContext ctx, SetBeadasAutoPontRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var szId = db.GetBeadasSzamonkeresId(beadasId);
    if (szId == null) return Results.NotFound();
    var sz = db.GetSzamonkeres(szId.Value);
    if (sz == null) return Results.NotFound();
    if (!sz.OktatoEmail.Equals(GetOktatoEmail(ctx), StringComparison.OrdinalIgnoreCase)) return NincsJog();
    if (req.Reszletek != null && req.Reszletek.Length > 20000) return Results.BadRequest(new { error = "Túl hosszú" });
    var ok = db.SetBeadasAutoPont(beadasId, req.Pont, req.Reszletek);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Számonkérés lezárása (aktiv → lezart)
app.MapPatch("/api/szamonkeres/{id:int}/lezar", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var email = GetOktatoEmail(ctx);
    var ok = db.SetSzamonkeresStatusz(id, "lezart", email);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Eredmények kiadása (lezart → kiadva)
app.MapPatch("/api/szamonkeres/{id:int}/kuldj", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var email = GetOktatoEmail(ctx);
    var ok = db.SetSzamonkeresStatusz(id, "kiadva", email);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Tanuló lekéri a kiadott eredményeit (oktató ?email= query paraméterrel más tanulóét is lekérheti)
app.MapGet("/api/szamonkeres/eredmeny", (HttpContext ctx, Database db) =>
{
    var (valid, tokenIdentity, tokenRole) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    string email;
    if (IsPrivilegedRole(tokenRole))
    {
        var q = ctx.Request.Query["email"].FirstOrDefault();
        email = NormalizeSchoolEmail(!string.IsNullOrEmpty(q) ? q : tokenIdentity);
    }
    else
    {
        email = NormalizeSchoolEmail(tokenIdentity);
    }
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    var kiadottak = db.GetKiadottEredmenyek(email);
    return Results.Ok(kiadottak);
});

// ── Oktatói haladás dashboard ─────────────────────────────────────────────────

app.MapGet("/api/haladas", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var osztaly = ctx.Request.Query["osztaly"].FirstOrDefault();
    var l = LathatoTanulok(ctx);
    var lista = db.GetHaladasByOsztaly(osztaly);
    return Results.Ok(l == null ? lista : lista.Where(x => l.Contains(x.Email)).ToList());
});

// Kötelező elemek teljesítési statisztikája (tanuló token is elég – nincs PII)
app.MapGet("/api/stats/kotelezo", (HttpContext ctx, Database db) =>
{
    var (valid, _, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var evfolyam = ctx.Request.Query["evfolyam"].FirstOrDefault();
    var osztaly  = ctx.Request.Query["osztaly"].FirstOrDefault();
    var csoport  = ctx.Request.Query["csoport"].FirstOrDefault();
    return Results.Ok(db.GetKotelezoStats(evfolyam, osztaly, csoport));
});

app.MapGet("/api/haladas/osszesito", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetHaladasOsztalySummary(LathatoTanulok(ctx)));
});

app.MapGet("/api/haladas/tanulo/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var decoded = Uri.UnescapeDataString(email);
    if (!LathatoTanulo(ctx, decoded)) return NincsJog();
    var detail = db.GetHaladasTanuloDetail(decoded);
    return detail is null ? Results.NotFound() : Results.Ok(detail);
});

// ── GAS proxy (megoldások & tippek) ──────────────────────────────────────────
// A GAS_URL és GAS_ADMIN_PASSWORD env változókban tárolt, nem a frontendben.

app.MapPost("/api/gas/save-megoldas", async (HttpContext ctx, SaveMegoldasRequest req) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (string.IsNullOrEmpty(gasUrl)) return Results.Problem("GAS_URL nincs konfigurálva");
    using var http = new HttpClient();
    var payload = System.Text.Json.JsonSerializer.Serialize(new
    {
        admin_password = gasAdminPass,
        feladatId = req.FeladatId,
        solution  = req.Solution,
        hint1     = req.Hint1,
        hint2     = req.Hint2,
        hint3     = req.Hint3
    });
    var resp = await http.PostAsync(gasUrl + "?action=saveMegoldas",
        new StringContent(payload, Encoding.UTF8, "application/json"));
    var body = await resp.Content.ReadAsStringAsync();
    return Results.Content(body, "application/json");
});

app.MapGet("/api/gas/get-megoldasok", async (HttpContext ctx) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (string.IsNullOrEmpty(gasUrl)) return Results.Problem("GAS_URL nincs konfigurálva");
    using var http = new HttpClient();
    var resp = await http.GetAsync(gasUrl + "?action=getMegoldasok");
    var body = await resp.Content.ReadAsStringAsync();
    return Results.Content(body, "application/json");
});

// ── Kódpárbaj ────────────────────────────────────────────────────────────────

app.MapPost("/api/duel/invite", (HttpContext ctx, DuelInviteRequest req, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var u = db.GetUserByEmail(email);
    if (u == null) return Results.Unauthorized();
    var nev = $"{u.Vezeteknev} {u.Keresztnev}".Trim();
    var opponent = db.GetUserByEmail(NormalizeSchoolEmail(req.OpponentEmail));
    var opNev = opponent != null ? $"{opponent.Vezeteknev} {opponent.Keresztnev}".Trim() : req.OpponentEmail;
    var id = db.CreateDuel(email, nev, NormalizeSchoolEmail(req.OpponentEmail), opNev, req.TaskNumber, req.TaskTitle);
    return Results.Ok(new { id });
});

app.MapGet("/api/duel/incoming", (HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    return Results.Ok(db.GetIncomingDuels(email));
});

app.MapPost("/api/duel/{id}/respond", (int id, HttpContext ctx, DuelRespondRequest req, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var ok = db.RespondDuel(id, email, req.Accept);
    return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = "Nem sikerült" });
});

app.MapGet("/api/duel/{id}/status", (int id, HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var d = db.GetDuel(id);
    if (d == null) return Results.NotFound();
    var isParticipant = d.ChallengerEmail.Equals(email, StringComparison.OrdinalIgnoreCase)
                     || d.OpponentEmail.Equals(email, StringComparison.OrdinalIgnoreCase);
    if (!isParticipant) return NincsJog();
    // Lejárt pending → expired
    if (d.Status == "pending")
    {
        var created = DateTime.Parse(d.CreatedAt);
        if ((DateTime.Now - created).TotalMinutes > 2) { db.RespondDuel(id, d.OpponentEmail, false); d = db.GetDuel(id)!; d.Status = "expired"; }
    }
    return Results.Ok(d);
});

app.MapPost("/api/duel/{id}/submit", (int id, HttpContext ctx, DuelSubmitRequest req, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var (ok, winner) = db.SubmitDuelScore(id, email, req.Score, req.MaxScore, req.ElapsedSeconds);
    return ok ? Results.Ok(new { ok = true, winner }) : Results.BadRequest(new { error = "Nem sikerült" });
});

// ── Duel chat ────────────────────────────────────────────────────────────────
app.MapGet("/api/duel/{id}/chat", (int id, HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var d = db.GetDuel(id);
    if (d == null) return Results.NotFound();
    var isParticipant = d.ChallengerEmail.Equals(email, StringComparison.OrdinalIgnoreCase)
                     || d.OpponentEmail.Equals(email, StringComparison.OrdinalIgnoreCase);
    if (!isParticipant) return NincsJog();
    var sinceId = int.TryParse(ctx.Request.Query["since_id"], out var s) ? s : 0;
    return Results.Ok(db.GetChatMessages(sinceId, $"duel_{id}"));
});

app.MapPost("/api/duel/{id}/chat", (int id, HttpContext ctx, ChatSendRequest req, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var d = db.GetDuel(id);
    if (d == null) return Results.NotFound();
    var isParticipant = d.ChallengerEmail.Equals(email, StringComparison.OrdinalIgnoreCase)
                     || d.OpponentEmail.Equals(email, StringComparison.OrdinalIgnoreCase);
    if (!isParticipant) return NincsJog();
    if (string.IsNullOrWhiteSpace(req.Message) || req.Message.Length > 500)
        return Results.BadRequest(new { error = "Érvénytelen üzenet" });
    var u = db.GetUserByEmail(email);
    var nev = u != null ? $"{u.Vezeteknev} {u.Keresztnev}".Trim() : email;
    var msgId = db.SendChatMessage(email, nev, "tanuló", req.Message, $"duel_{id}");
    return Results.Ok(new { id = msgId });
});

app.MapGet("/api/duel/stats/{email}", (string email, HttpContext ctx, Database db) =>
{
    var (valid, _, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    return Results.Ok(db.GetDuelStats(NormalizeSchoolEmail(email)));
});

app.MapGet("/api/duel/online", (HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var ef = ctx.Request.Query["evfolyam"].ToString();
    var oz = ctx.Request.Query["osztaly"].ToString();
    var cs = ctx.Request.Query["csoport"].ToString();
    if (string.IsNullOrEmpty(ef) || string.IsNullOrEmpty(oz) || string.IsNullOrEmpty(cs))
        return Results.BadRequest(new { error = "evfolyam, osztaly, csoport kötelező" });
    var email = NormalizeSchoolEmail(identity);
    return Results.Ok(db.GetOnlineGroupMembers(ef, oz, cs, email));
});

// Időzóna-diagnosztika (csak oktató): mit lát a szerver – TZ változó, tzdata, .NET és SQLite helyi idő
app.MapGet("/api/admin/ido", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(new
    {
        tz = Environment.GetEnvironmentVariable("TZ"),
        zoneinfoBudapest = File.Exists("/usr/share/zoneinfo/Europe/Budapest"),
        zoneinfoMappa = Directory.Exists("/usr/share/zoneinfo"),
        tzdir = Environment.GetEnvironmentVariable("TZDIR"),
        dotnetHelyi = DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"),
        dotnetUtc = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss"),
        dotnetZona = TimeZoneInfo.Local.Id,
        sqliteHelyi = db.SqliteIdo("datetime('now','localtime')"),
        sqliteUtc = db.SqliteIdo("datetime('now')")
    });
});

// ── Oktatói jogosultságok ────────────────────────────────────────────────────

// Saját jogok (a portál ez alapján mutatja a kártyákat): GET /api/oktato/jogaim
app.MapGet("/api/oktato/jogaim", (HttpContext ctx, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid || !IsPrivilegedRole(role)) return Results.Unauthorized();
    var admin = IsAdminIdentity(identity);
    var jogok = admin ? Database.OktatoMindenJog.ToList() : db.GetOktatoJogok(identity);
    return Results.Ok(new { admin, jogok });
});

// Admin: minden oktató a jogaival + a lehetséges kulcsok: GET /api/admin/oktato-jogok
app.MapGet("/api/admin/oktato-jogok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog();
    var oktatok = db.GetOktatokJogokkal().Select(o => new
    {
        email = o.Email, nev = o.Nev, jogok = o.Jogok, admin = IsAdminIdentity(o.Email)
    });
    var varolista = db.GetOktatoVarolista().Select(v => new { email = v.Email, nev = v.Nev, createdAt = v.CreatedAt });
    return Results.Ok(new { csomagok = Database.OktatoCsomagok, extra = Database.OktatoExtraSzerepek, oktatok, varolista });
});

// Admin: jóváhagyásra váró oktatói regisztráció elfogadása / elutasítása (az elutasítás törli a fiókot)
// POST / DELETE /api/admin/oktato-jovahagyas/{email}
app.MapPost("/api/admin/oktato-jovahagyas/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog();
    return db.OktatoJovahagy(Uri.UnescapeDataString(email)) ? Results.Ok(new { success = true }) : Results.NotFound(new { error = "Nincs ilyen várakozó oktató." });
});
app.MapDelete("/api/admin/oktato-jovahagyas/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog();
    return db.OktatoElutasit(Uri.UnescapeDataString(email)) ? Results.Ok(new { success = true }) : Results.NotFound(new { error = "Nincs ilyen várakozó oktató." });
});

// Admin: egy oktató jogainak beállítása: PUT /api/admin/oktato-jogok  { email, jogok: [...] }
app.MapPut("/api/admin/oktato-jogok", (HttpContext ctx, OktatoJogMentes req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!IsAdmin(ctx)) return NincsJog();
    var email = (req.Email ?? "").Trim().ToLowerInvariant();
    if (!db.LetezoOktato(email)) return Results.NotFound(new { error = "Nincs ilyen oktató." });
    var jogok = req.Jogok ?? new List<string>();
    if (jogok.Count > 30 || jogok.Any(j => !Database.OktatoMindenJog.Contains((j ?? "").Trim().ToLowerInvariant())))
        return Results.BadRequest(new { error = "Ismeretlen jogosultság." });
    return Results.Ok(new { success = true, email, jogok = db.SetOktatoJogok(email, jogok) });
});

// ── Csoportjaim (oktatói munkaeszköz) ────────────────────────────────────────
// Az órarend és az óranapló az oktató azonosítójához kötött (több oktató is használhatja).

string OktatoAzonosito(HttpContext ctx)
{
    var (_, identity, _) = InspectAuthContext(ctx);
    var id = (identity ?? "").Trim().ToLowerInvariant();
    // Az admin két azonosítója (a környezeti „admin” felhasználó és Réka email-címe) ugyanaz az ember:
    // az órarend, óranapló, gyakorló-kiadás eddig az „admin” név alatt gyűlt – mindkettő azt lássa.
    return IsAdminIdentity(id) ? adminEnvUser.Trim().ToLowerInvariant() : id;
}

// Kinek az órarendje: alapból a sajátja; ?oktato=email csak adminnak (más oktató órarendjének szerkesztése).
string? OrarendGazda(HttpContext ctx)
{
    var masik = (ctx.Request.Query["oktato"].FirstOrDefault() ?? "").Trim().ToLowerInvariant();
    if (string.IsNullOrEmpty(masik) || masik == OktatoAzonosito(ctx) || IsAdminIdentity(masik)) return OktatoAzonosito(ctx);
    return IsAdmin(ctx) && db.LetezoOktato(masik) ? masik : null;
}

// Az órarend csoportválasztójához: a rendszerben létező (regisztrált tanulóval bíró) évfolyam/osztály/csoport
app.MapGet("/api/csoportjaim/letezo-csoportok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.LetezoCsoportok());
});

app.MapGet("/api/csoportjaim/orarend", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var tanev = ctx.Request.Query["tanev"].FirstOrDefault() ?? Database.AktualisTanev();
    var kie = OrarendGazda(ctx);
    if (kie == null) return NincsJog();
    return Results.Ok(db.GetOrarend(kie, tanev));
});

app.MapPut("/api/csoportjaim/orarend", (HttpContext ctx, OrarendMentes req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (req.Felev is not (1 or 2)) return Results.BadRequest(new { error = "A félév 1 vagy 2 lehet." });
    var orak = req.Orak ?? new();
    if (orak.Count > 100 || orak.Any(o => o.Nap is < 1 or > 5 || o.Ora is < 0 or > 10
            || string.IsNullOrWhiteSpace(o.Evfolyam) || string.IsNullOrWhiteSpace(o.Osztaly)
            || o.Evfolyam.Length > 5 || o.Osztaly.Length > 3 || (o.Csoport?.Length ?? 0) > 10 || (o.Terem?.Length ?? 0) > 30))
        return Results.BadRequest(new { error = "Érvénytelen órarend-adat." });
    var tanev = string.IsNullOrWhiteSpace(req.Tanev) ? Database.AktualisTanev() : req.Tanev.Trim();
    var kie = OrarendGazda(ctx);
    if (kie == null) return NincsJog();
    var db_ = db.SetOrarend(kie, tanev, req.Felev, orak);
    return Results.Ok(new { success = true, orak = db_ });
});

app.MapGet("/api/csoportjaim/naplo", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var csoport = ctx.Request.Query["csoport"].FirstOrDefault();
    return string.IsNullOrWhiteSpace(csoport)
        ? Results.Ok(db.GetNaploUtolsok(OktatoAzonosito(ctx)))
        : Results.Ok(db.GetNaplo(OktatoAzonosito(ctx), csoport.Trim()));
});

IResult NaploMentesKezelo(HttpContext ctx, int id, NaploMentes req, Database db)
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    static bool Hosszu(string? s, int max) => (s?.Length ?? 0) > max;
    if (string.IsNullOrWhiteSpace(req.Csoport) || req.Csoport.Length > 30
        || !System.Text.RegularExpressions.Regex.IsMatch(req.Datum ?? "", @"^\d{4}-\d{2}-\d{2}$")
        || Hosszu(req.MitVettunk, 4000) || Hosszu(req.Kovetkezo, 2000) || Hosszu(req.Hazi, 2000)
        || Hosszu(req.Megjegyzes, 4000) || Hosszu(req.Temak, 2000))
        return Results.BadRequest(new { error = "Érvénytelen napló-adat." });
    var ujId = db.SaveNaplo(OktatoAzonosito(ctx), id, req with { Csoport = req.Csoport.Trim() });
    return ujId == 0 ? Results.NotFound() : Results.Ok(new { success = true, id = ujId });
}
app.MapPost("/api/csoportjaim/naplo", (HttpContext ctx, NaploMentes req, Database db) => NaploMentesKezelo(ctx, 0, req, db));
app.MapPut("/api/csoportjaim/naplo/{id:int}", (int id, HttpContext ctx, NaploMentes req, Database db) => NaploMentesKezelo(ctx, id, req, db));

app.MapDelete("/api/csoportjaim/naplo/{id:int}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return db.DeleteNaplo(OktatoAzonosito(ctx), id) ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Kik dolgoznak most a rendszerben, és melyik oldalon (utóbbi 2 perc)
app.MapGet("/api/csoportjaim/online", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var l = LathatoTanulok(ctx);
    var online = db.GetOnlineTanulok();
    return Results.Ok(l == null ? online : online.Where(x => l.Contains(x.Email)).ToList());
});

// ── Gyakorló feladatok: csoportonkénti feloldás ─────────────────────────────

// Tanuló: a csoportjának feloldott feladatai. Oktató: mindent lát (mind = true).
app.MapGet("/api/gyakorlo/feloldott", (HttpContext ctx, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (IsPrivilegedRole(role)) return Results.Ok(new { mind = true, feladatok = Array.Empty<string>() });
    var email = NormalizeSchoolEmail(identity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(new { mind = false, feladatok = db.GetGyakorloFeloldottTanulonak(email) });
});

app.MapGet("/api/oktato/gyakorlo/feloldas", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var csoport = ctx.Request.Query["csoport"].FirstOrDefault()?.Trim();
    if (string.IsNullOrEmpty(csoport) || csoport.Length > 30) return Results.BadRequest(new { error = "Hiányzó csoport." });
    return Results.Ok(db.GetGyakorloFeloldas(OktatoAzonosito(ctx), csoport));
});

// Az oktató összes kiadása egy naptól: GET /api/oktato/gyakorlo/feloldas/osszes?tol=ÉÉÉÉ-HH-NN
app.MapGet("/api/oktato/gyakorlo/feloldas/osszes", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var tol = ctx.Request.Query["tol"].FirstOrDefault()?.Trim() ?? "";
    if (!System.Text.RegularExpressions.Regex.IsMatch(tol, @"^\d{4}-\d{2}-\d{2}$")) return Results.BadRequest(new { error = "Hibás dátum." });
    return Results.Ok(db.GetGyakorloFeloldasOsszes(OktatoAzonosito(ctx), tol));
});

app.MapPut("/api/oktato/gyakorlo/feloldas", (HttpContext ctx, GyakorloFeloldasMentes req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "python")) return NincsJog(); // a gyakorló feladatok a Python csomaghoz tartoznak
    var feladatok = req.Feladatok ?? new();
    var datum = string.IsNullOrWhiteSpace(req.Datum) ? DateTime.Now.ToString("yyyy-MM-dd") : req.Datum.Trim();
    if (string.IsNullOrWhiteSpace(req.Csoport) || req.Csoport.Length > 30 || feladatok.Count is 0 or > 200
        || feladatok.Any(f => !System.Text.RegularExpressions.Regex.IsMatch(f ?? "", @"^[a-z0-9_]{1,40}$"))
        || !System.Text.RegularExpressions.Regex.IsMatch(datum, @"^\d{4}-\d{2}-\d{2}$"))
        return Results.BadRequest(new { error = "Érvénytelen feloldási adat." });
    db.SetGyakorloFeloldas(OktatoAzonosito(ctx), req.Csoport.Trim(), feladatok, req.Feloldva, datum);
    return Results.Ok(new { success = true });
});

// ── Tanári segítség (Óra mód) ───────────────────────────────────────────────

// Tanuló: „Tanári segítség” – feladat + kód + rövid üzenet
app.MapPost("/api/segitseg", (HttpContext ctx, SegitsegKeres req, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    if (IsPrivilegedRole(role) || role == "vendeg") return Results.Ok(new { skipped = true });
    var email = NormalizeSchoolEmail(identity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    var targy = (req.Targy ?? "").Trim().ToLowerInvariant();
    if (targy is not ("python" or "web") || !System.Text.RegularExpressions.Regex.IsMatch(req.Feladat ?? "", @"^[a-z0-9_]{1,60}$")
        || (req.Kod?.Length ?? 0) > 20000 || (req.Uzenet?.Length ?? 0) > 500 || (req.FeladatNev?.Length ?? 0) > 120)
        return Results.BadRequest(new { error = "Érvénytelen kérés." });
    var id = db.SegitsegKer(email, targy, req.Feladat!, req.FeladatNev?.Trim(), req.Kod, string.IsNullOrWhiteSpace(req.Uzenet) ? null : req.Uzenet.Trim());
    return id is null ? Results.BadRequest(new { error = "Ma már túl sok segítségkérés volt." }) : Results.Ok(new { id });
});

// Tanuló: saját mai kérései és a tanár válasza
app.MapGet("/api/segitseg/sajat", (HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(db.SegitsegSajat(email));
});

// Tanuló: „Megoldottam” – lezárja a saját kérését
app.MapPost("/api/segitseg/{id:int}/lezar", (int id, HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    if (string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return db.SegitsegAllapot(id, "lezart", null, null, email) ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Oktató: a csoport kérései (kóddal) – alapból a maiak, ?datum=ÉÉÉÉ-HH-NN egy korábbi napé
app.MapGet("/api/oktato/segitseg", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var csoport = ctx.Request.Query["csoport"].FirstOrDefault()?.Trim();
    if (string.IsNullOrEmpty(csoport) || csoport.Length > 30) return Results.BadRequest(new { error = "Hiányzó csoport." });
    var datum = ctx.Request.Query["datum"].FirstOrDefault()?.Trim();
    if (!string.IsNullOrEmpty(datum) && !System.Text.RegularExpressions.Regex.IsMatch(datum, @"^\d{4}-\d{2}-\d{2}$"))
        return Results.BadRequest(new { error = "Hibás dátum." });
    var l = LathatoTanulok(ctx);
    var kerek = db.SegitsegCsoport(csoport, string.IsNullOrEmpty(datum) ? null : datum);
    return Results.Ok(l == null ? kerek : kerek.Where(x => l.Contains(x.Email)).ToList());
});

// Oktató: a saját csoportjainak válaszra váró kérései (a jelzőhöz minden oktatói oldalon)
app.MapGet("/api/oktato/segitseg/nyitott", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.SegitsegNyitott(OktatoAzonosito(ctx), Database.AktualisTanev()));
});

// Oktató: minden segítségkérés egy naptól (Korábbi óráim áttekintő): GET /api/oktato/segitseg/idoszak?tol=ÉÉÉÉ-HH-NN
app.MapGet("/api/oktato/segitseg/idoszak", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var tol = ctx.Request.Query["tol"].FirstOrDefault()?.Trim() ?? "";
    if (!System.Text.RegularExpressions.Regex.IsMatch(tol, @"^\d{4}-\d{2}-\d{2}$")) return Results.BadRequest(new { error = "Hibás dátum." });
    var l = LathatoTanulok(ctx);
    var kerek = db.SegitsegIdoszak(tol);
    return Results.Ok(l == null ? kerek : kerek.Where(x => l.Contains(x.Email)).ToList());
});

// Oktató: válasz szövegben, vagy „Odamegyek”
app.MapPost("/api/oktato/segitseg/{id:int}/valasz", (int id, HttpContext ctx, SegitsegValasz req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var szoveg = string.IsNullOrWhiteSpace(req.Valasz) ? null : req.Valasz.Trim();
    if ((szoveg?.Length ?? 0) > 1000 || (szoveg is null && !req.Odamegy)) return Results.BadRequest(new { error = "Üres válasz." });
    var ok = db.SegitsegAllapot(id, req.Odamegy ? "odamegy" : "valasz", szoveg, OktatoAzonosito(ctx), null);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// ── Chat ──────────────────────────────────────────────────────────────────────

// Üzenetek lekérése (tesztelő vagy oktató) – channel: 'tesztelok' | 'oktatok'
app.MapGet("/api/chat", (HttpContext ctx, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var isTesztelő = db.IsTesztelő(email);
    var isOktato = IsPrivilegedRole(role);
    if (!isOktato && !isTesztelő) return NincsJog();
    var sinceId = int.TryParse(ctx.Request.Query["since_id"], out var s) ? s : 0;
    var channelParam = ctx.Request.Query["channel"].ToString();
    // Tesztelő csak a tesztelok csatornát olvashatja
    var channel = (channelParam == "oktatok" && isOktato) ? "oktatok" : "tesztelok";
    return Results.Ok(db.GetChatMessages(sinceId, channel));
});

// Üzenet küldése (tesztelő vagy oktató)
app.MapPost("/api/chat", (HttpContext ctx, ChatSendRequest req, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var email = NormalizeSchoolEmail(identity);
    var isTesztelő = db.IsTesztelő(email);
    var isOktato = IsPrivilegedRole(role);
    if (!isOktato && !isTesztelő) return NincsJog();
    if (string.IsNullOrWhiteSpace(req.Message) || req.Message.Length > 2000)
        return Results.BadRequest(new { error = "Érvénytelen üzenet" });
    var u = db.GetUserByEmail(email);
    var nev = u != null ? $"{u.Vezeteknev} {u.Keresztnev}".Trim() : email;
    var szerep = isOktato ? "oktato" : "tesztelő";
    // Tesztelő mindig a tesztelok csatornába ír; oktató választhat
    var channel = (!isOktato || req.Channel != "oktatok") ? "tesztelok" : "oktatok";
    var id = db.SendChatMessage(email, nev, szerep, req.Message, channel);
    return Results.Ok(new { id });
});

// ── Távközlési technikus vizsga ───────────────────────────────────────────────

// Hálózatépítő (Réka, 2026-12-15): ugyanezek a végpontok /api/halozatepito/ alatt, saját táblával és saját joggal.
void SzakmaiTesztVegpontok(string szakma, string jog, string[] modok)
{
app.MapPost($"/api/{szakma}/submit", (HttpContext ctx, TavolkozlesSubmitRequest req, Database db) =>
{
    // Réka (2026-12-13): az eredmény mindig jusson el a tanárhoz. Belépett tanulónál a név és az email
    // a fiókból jön (így látja a saját fejlődését); belépés nélkül a beírt névvel mentjük.
    var nev = (req.Nev ?? "").Trim();
    string? email = null;
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (valid)
    {
        var u = db.GetUserByEmail(identity);
        if (u != null && u.Szerep == "tanulo" && identity is not ("tesztelek@kkszki.hu" or "bot@kkszki.hu"))
        {
            email = u.Email.Trim().ToLowerInvariant();
            var fiokNev = $"{u.Vezeteknev} {u.Keresztnev}".Trim();
            if (fiokNev.Length > 0) nev = fiokNev;
        }
    }
    if (string.IsNullOrWhiteSpace(nev))
        return Results.BadRequest(new { error = "Nev megadása kötelező" });
    if (nev.Length > 80) nev = nev[..80];
    if (req.Eredmeny == null) return Results.BadRequest(new { error = "Eredmény hiányzik" });
    var mod = req.Mod != null && modok.Contains(req.Mod) ? req.Mod : null;
    var valaszokJson = JsonSerializer.Serialize(req.Valaszok ?? new List<TavolkozlesValaszDto>(),
        new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
    var id = db.SaveSzakmaiTesztResult(szakma, req, valaszokJson, nev, email, mod);
    return Results.Ok(new { id, fiokhoz = email != null });
});

// A belépett tanuló saját (belépve kitöltött) eredményei – a fejlődése
app.MapGet($"/api/{szakma}/sajat", (HttpContext ctx, Database db) =>
{
    var (valid, identity, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    return Results.Ok(db.GetSzakmaiTesztResults(szakma, identity));
});

app.MapGet($"/api/{szakma}/results", (HttpContext ctx, Database db) =>
{
    // a szakma jogával rendelkező oktató és az admin
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, jog)) return NincsJog();
    return Results.Ok(db.GetSzakmaiTesztResults(szakma));
});
}
// Távközlés: „tavkozles” jogú oktató (Sándor Péter) és az admin
SzakmaiTesztVegpontok("tavolkozles", "tavkozles", new[] { "vizsga", "osztv", "gyakorlas" });
// Hálózatépítő (Réka, 2026-12-15): „halozatepito” jogú oktató és az admin; OSZTV (60%), szakmai vizsga (40%), gyakorlás
SzakmaiTesztVegpontok("halozatepito", "halozatepito", new[] { "vizsga", "osztv", "gyakorlas" });

// ── Havi jegyek ──────────────────────────────────────────────────────────────

// Számítás + mentés (csak oktató) — POST /api/havijegy/calculate?ev=2026&honap=3
app.MapPost("/api/havijegy/calculate", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!int.TryParse(ctx.Request.Query["ev"],    out var ev))    return Results.BadRequest(new { error = "ev hiányzik" });
    if (!int.TryParse(ctx.Request.Query["honap"], out var honap)) return Results.BadRequest(new { error = "honap hiányzik" });
    if (!Database.UjTanevHonap(ev, honap) && (honap < 3 || honap > 5)) return Results.BadRequest(new { error = "ismeretlen hónap" });
    if (Database.UjTanevHonap(ev, honap) && !Database.UjHonapokEddig(new DateTime(ev, honap, 28)).Contains((ev, honap))) return Results.BadRequest(new { error = "ez a hónap még nincs kiadva" });

    var KIZART = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "tesztelek@kkszki.hu", "bot@kkszki.hu" };
    var diakok = db.GetAllUsers().Where(u => u.Szerep == "tanulo" && u.Evfolyam == "10" && !KIZART.Contains(u.Email)).ToList();
    var eredmenyek = new List<HaviJegyRow>();
    foreach (var d in diakok)
    {
        var sor = db.CalcHaviJegy(d.Email, ev, honap);
        sor.Nev      = d.Nev;
        sor.Osztaly  = d.Osztaly;
        sor.Csoport  = d.Csoport;
        sor.Evfolyam = d.Evfolyam;
        db.UpsertHaviJegy(sor);
    }
    var l = LathatoTanulok(ctx);
    var jegyek = db.GetHaviJegyek(ev, honap);
    return Results.Ok(l == null ? jegyek : jegyek.Where(x => l.Contains(x.Email)).ToList());
});

// Tanári lista lekérése — GET /api/havijegy?ev=2026&honap=3
app.MapGet("/api/havijegy", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!int.TryParse(ctx.Request.Query["ev"],    out var ev))    return Results.BadRequest(new { error = "ev hiányzik" });
    if (!int.TryParse(ctx.Request.Query["honap"], out var honap)) return Results.BadRequest(new { error = "honap hiányzik" });
    var l = LathatoTanulok(ctx);
    var jegyek = db.GetHaviJegyek(ev, honap);
    return Results.Ok(l == null ? jegyek : jegyek.Where(x => l.Contains(x.Email)).ToList());
});

// Saját jegyek (diák) — GET /api/havijegy/sajat
app.MapGet("/api/havijegy/sajat", (HttpContext ctx, Database db) =>
{
    var (valid, email, _) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email)) return Results.Unauthorized();
    return Results.Ok(db.GetSajatHaviJegyek(email));
});

// Előnézet (diák) — GET /api/havijegy/preview?ev=2026&honap=3
app.MapGet("/api/havijegy/preview", (HttpContext ctx, Database db) =>
{
    var (valid, email, _) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email)) return Results.Unauthorized();
    if (!int.TryParse(ctx.Request.Query["ev"],    out var ev))    return Results.BadRequest(new { error = "ev hiányzik" });
    if (!int.TryParse(ctx.Request.Query["honap"], out var honap)) return Results.BadRequest(new { error = "honap hiányzik" });
    var sor = db.CalcHaviJegy(email, ev, honap);
    return Results.Ok(sor);
});

// Aktuális részletes jegyállapot (diák) — GET /api/havijegy/aktualis
app.MapGet("/api/havijegy/aktualis", (HttpContext ctx, Database db) =>
{
    var (valid, email, _) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email)) return Results.Unauthorized();
    var eredmenyek = Database.UjHonapokEddig(DateTime.Now)
        .Select(m => db.CalcAktualisReszlet(email, m.Ev, m.Honap))
        .ToList();
    return Results.Ok(eredmenyek);
});

// Saját jegy automatikus frissítése (diák hívja, profil betöltésekor) — POST /api/havijegy/refresh-own
// Csak nem-véglegesített jegyeket frissít; véglegesített tanári jegyet nem írja felül.
app.MapPost("/api/havijegy/refresh-own", (HttpContext ctx, Database db) =>
{
    var (valid, email, role) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email)) return Results.Unauthorized();
    if (role == "vendeg") return Results.Ok(new { skipped = true });

    var results = new List<HaviJegyRow>();
    foreach (var m in Database.UjHonapokEddig(DateTime.Now))
    {
        var sor = db.CalcHaviJegy(email, m.Ev, m.Honap);
        db.UpsertHaviJegy(sor);   // csak ha veglegesitve=0
        results.Add(sor);
    }
    return Results.Ok(results);
});

// A tanuló kódjának mentése (próbálkozás vagy megoldás) — POST /api/megoldas  (csak saját fiók)
app.MapPost("/api/megoldas", (HttpContext ctx, MegoldasRequest req, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var em = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(em)) return Results.BadRequest(new { error = "Érvénytelen email cím" });
    if (!IsSelfOrPrivileged(identity, role, em)) return NincsJog();
    if (role == "vendeg") return Results.Ok(new { skipped = true });
    var targy = (req.Targy ?? "").Trim().ToLowerInvariant();
    if (targy is not ("python" or "web")) return Results.BadRequest(new { error = "Érvénytelen tantárgy" });
    if (string.IsNullOrWhiteSpace(req.Feladat) || req.Feladat.Length > 200) return Results.BadRequest(new { error = "Érvénytelen feladat" });
    if (string.IsNullOrWhiteSpace(req.Kod)) return Results.Ok(new { skipped = true });
    if (req.MaxPont <= 0 || req.Pont < 0 || req.Pont > req.MaxPont) return Results.BadRequest(new { error = "Érvénytelen adat" });
    db.SaveMegoldas(req with { Email = em, Targy = targy });
    return Results.Ok(new { success = true });
});

// Tanuló megoldásai (kód nélkül) — GET /api/oktato/megoldasok/{email}
app.MapGet("/api/oktato/megoldasok/{email}", (string email, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var em = NormalizeSchoolEmail(Uri.UnescapeDataString(email));
    if (string.IsNullOrEmpty(em)) return Results.BadRequest(new { error = "Érvénytelen email cím" });
    if (!LathatoTanulo(ctx, em)) return NincsJog();
    return Results.Ok(new { megoldasok = db.GetMegoldasok(em), plusz = db.GetTanariPlusz(em) });
});

// Egy megoldás kódja — GET /api/oktato/megoldas/{id}
app.MapGet("/api/oktato/megoldas/{id:int}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var m = db.GetMegoldas(id);
    return m == null ? Results.NotFound() : Results.Ok(m);
});

// Megoldás elfogadása teljes pontosnak — POST /api/oktato/megoldas/{id}/elfogad
app.MapPost("/api/oktato/megoldas/{id:int}/elfogad", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return db.ElfogadMegoldas(id) ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Tanári plusz pont — POST /api/oktato/plusz, törlés: DELETE /api/oktato/plusz/{id}
app.MapPost("/api/oktato/plusz", (HttpContext ctx, PluszRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var em = NormalizeSchoolEmail(req.Email);
    if (string.IsNullOrEmpty(em)) return Results.BadRequest(new { error = "Érvénytelen email cím" });
    if (req.Pont < 1 || req.Pont > 20) return Results.BadRequest(new { error = "A pont 1 és 20 között lehet" });
    var most = DateTime.Now;
    var id = db.AddTanariPlusz(em, most.Year, most.Month, req.Pont, req.Indok?.Trim(), req.MegoldasId, GetOktatoEmail(ctx));
    return Results.Ok(new { success = true, id });
});
app.MapDelete("/api/oktato/plusz/{id:int}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return db.DeleteTanariPlusz(id) ? Results.Ok(new { success = true }) : Results.NotFound();
});

// ── Órai sprint ─────────────────────────────────────────────────────────────
// Tanár: létrehozás
app.MapPost("/api/oktato/sprint", (HttpContext ctx, SprintCreateRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "python")) return NincsJog(); // a Python sprint a Python csomaghoz tartozik
    if (string.IsNullOrWhiteSpace(req.Cim) || string.IsNullOrWhiteSpace(req.Leiras))
        return Results.BadRequest(new { error = "Cím és feladatleírás kötelező" });
    if (req.Cim.Length > 200 || req.Leiras.Length > 8000) return Results.BadRequest(new { error = "Túl hosszú szöveg" });
    var tesztek = (req.Tesztek ?? new List<string>()).Where(t => !string.IsNullOrWhiteSpace(t) && t.Contains(':')).Take(30).ToList();
    var id = db.CreateSprint(req with { Tesztek = tesztek }, GetOktatoEmail(ctx));
    return Results.Ok(new { success = true, id });
});

// Tanár: csoportok listája a célzáshoz
app.MapGet("/api/oktato/sprint/csoportok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var csoportok = db.SprintCsoportok();
    if (!IsAdmin(ctx))
    {
        // Nem admin oktató: csak az órarendjében szereplő csoportok
        var orak = db.GetOrarend(OktatoAzonosito(ctx), Database.AktualisTanev());
        csoportok = csoportok.Where(c => orak.Any(o => o.Evfolyam == c.Evfolyam
            && o.Osztaly.Equals(c.Osztaly, StringComparison.OrdinalIgnoreCase)
            && (string.IsNullOrEmpty(o.Csoport) || o.Csoport.Equals(c.Csoport, StringComparison.OrdinalIgnoreCase)))).ToList();
    }
    return Results.Ok(csoportok.Select(c => new { evfolyam = c.Evfolyam, osztaly = c.Osztaly, csoport = c.Csoport }));
});

// Tanár: élő állapot (csatlakozottak, leadások kóddal)
app.MapGet("/api/oktato/sprint/{id:int}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var s = db.GetSprint(id);
    if (s == null) return Results.NotFound();
    return Results.Ok(new
    {
        sprint = s, serverNow = Database.NowMs(),
        jelen = db.SprintJelenLista(id).Select(j => new { nev = j.Nev, email = j.Email }),
        beadasok = db.GetSprintBeadasok(id, true),
        jogosultak = s.Otos && !s.OtosKiosztva ? db.SprintJogosultak(s, false).Select(b => b.Nev).ToList() : new List<string>(),
        otosok = s.OtosKiosztva ? db.GetSprintOtosok(id).Select(o => new { nev = o.Nev, hely = o.Hely }) : null
    });
});

// Tanár: a legutóbbi sprint azonosítója (az oldal újratöltése után folytatáshoz)
app.MapPost("/api/oktato/sprint/{id:int}/rajt", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return db.SprintRajt(id) ? Results.Ok(new { success = true }) : Results.BadRequest(new { error = "A sprint már elindult vagy lezárult." });
});
app.MapPost("/api/oktato/sprint/{id:int}/vege", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return db.SprintVege(id) ? Results.Ok(new { success = true }) : Results.NotFound();
});
app.MapPost("/api/oktato/sprint/beadas/{bid:int}/dontes", (int bid, HttpContext ctx, SprintDontesRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return db.SetSprintBeadasAllapot(bid, req.Elfogad ? "elfogadva" : "elutasitva") ? Results.Ok(new { success = true }) : Results.NotFound();
});
// Tanár: 5-ös kiosztása a nyerteseknek (egyszer, a lezárt sprintnél)
app.MapPost("/api/oktato/sprint/{id:int}/otos", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var s = db.GetSprint(id);
    if (s == null) return Results.NotFound();
    if (!s.Otos) return Results.BadRequest(new { error = "Ez a sprint nem 5-ösért ment." });
    if (s.Status != "vege") return Results.BadRequest(new { error = "Előbb zárd le a sprintet." });
    if (s.OtosKiosztva) return Results.BadRequest(new { error = "Az 5-ös már ki lett osztva." });
    var nyertesek = db.SprintOtosKioszt(s);
    return Results.Ok(new { success = true, nyertesek = nyertesek.Select(n => new { nev = n.Nev, hely = n.Hely }) });
});

// Tanár: plusz pont a dobogósoknak (1. hely 3 pont, 2. hely 2 pont, 3. hely 1 pont)
app.MapPost("/api/oktato/sprint/{id:int}/plusz", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var s = db.GetSprint(id);
    if (s == null) return Results.NotFound();
    var most = DateTime.Now;
    var oktato = GetOktatoEmail(ctx);
    var dobogo = db.GetSprintBeadasok(id, false).Where(b => b.Rang is >= 1 and <= 3).OrderBy(b => b.Rang).ToList();
    foreach (var b in dobogo)
        db.AddTanariPlusz(b.Email, most.Year, most.Month, 4 - b.Rang, $"Sprint: {s.Cim} – {b.Rang}. hely", null, oktato);
    return Results.Ok(new { success = true, db = dobogo.Count });
});

// Diák: a számára kiírt aktív sprint (és jelenlét jelzése)
// A diák által látott állás: rang + (5-ösnél) kizártak jelölése és az 5-ösre jogosító hely
object AllasDiaknak(Database db, SprintRow s, List<SprintBeadasRow> beadasok, string email)
{
    var en = email.ToLower().Trim();
    var korabbi = s.Otos && s.Kizar ? db.SprintOtosKorabbi(Database.HonapKezdet(DateTime.Now)) : new HashSet<string>();
    int otosHely = 0;
    var lista = new List<object>();
    foreach (var b in beadasok.Where(b => b.Allapot != "elutasitva").OrderBy(b => b.Rang == 0 ? int.MaxValue : b.Rang))
    {
        bool kizart = korabbi.Contains(b.Email);
        int? oh = null;
        if (s.Otos && s.Mod == "gyors" && b.Rang > 0 && !kizart) oh = ++otosHely;
        lista.Add(new { nev = b.Nev, idoMs = b.IdoMs, allapot = b.Allapot, rang = b.Rang, en = b.Email == en, kizart, otosHely = oh });
    }
    return lista;
}

app.MapGet("/api/sprint/aktiv", (HttpContext ctx, Database db) =>
{
    var (valid, email, role) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email)) return Results.Unauthorized();
    if (role == "vendeg") return Results.Ok(new { sprint = (object?)null });
    var u = db.GetUserByEmail(email);
    var s = db.GetSprintDiaknak(u?.Evfolyam, u?.Osztaly, u?.Csoport);
    var now = Database.NowMs();
    if (s == null) return Results.Ok(new { sprint = (object?)null, serverNow = now });
    if (s.Status != "vege") db.SprintJelen(s.Id, email, (u == null ? email : (u.Vezeteknev + " " + u.Keresztnev).Trim()));
    var elindult = s.Status != "varakozik" && now >= s.StartMs;
    var beadasok = db.GetSprintBeadasok(s.Id, false);
    var enyem = beadasok.FirstOrDefault(b => b.Email == email.ToLower().Trim());
    return Results.Ok(new
    {
        serverNow = now,
        sprint = new
        {
            id = s.Id, cim = s.Cim, status = s.Status, startMs = s.StartMs, idoperc = s.Idoperc,
            leiras = elindult ? s.Leiras : null,
            tesztek = elindult ? s.Tesztek : null,
            jelen = db.SprintJelenLista(s.Id).Count,
            otos = s.Otos, helyek = s.Helyek, kizar = s.Kizar, mod = s.Mod, otosKiosztva = s.OtosKiosztva,
            otosok = s.OtosKiosztva ? db.GetSprintOtosok(s.Id).Select(o => new { nev = o.Nev, hely = o.Hely }) : null,
        },
        enyem = enyem == null ? null : new { allapot = enyem.Allapot, idoMs = enyem.IdoMs, rang = enyem.Rang },
        allas = AllasDiaknak(db, s, beadasok, email)
    });
});

// Diák: leadás
app.MapPost("/api/sprint/{id:int}/beadas", (int id, HttpContext ctx, SprintBeadasRequest req, Database db) =>
{
    var (valid, email, role) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email) || role == "vendeg") return Results.Unauthorized();
    if (string.IsNullOrWhiteSpace(req.Kod)) return Results.BadRequest(new { error = "Üres kód" });
    var u = db.GetUserByEmail(email);
    var (ok, hiba, sor) = db.SprintBead(id, email, (u == null ? email : (u.Vezeteknev + " " + u.Keresztnev).Trim()), req);
    if (!ok) return Results.BadRequest(new { error = hiba });
    return Results.Ok(new { success = true, allapot = sor?.Allapot, idoMs = sor?.IdoMs, rang = sor?.Rang });
});

// Tanári "mit tud már" jelzés — GET /api/oktato/tudasszint  (10. évfolyam, aktuális havi állással)
app.MapGet("/api/oktato/tudasszint", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var KIZART = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "tesztelek@kkszki.hu", "bot@kkszki.hu" };
    var lathato = LathatoTanulok(ctx);
    var most = DateTime.Now;
    var hon = Database.UjHonapokEddig(most).LastOrDefault();
    var lista = db.GetAllUsers()
        .Where(u => u.Szerep == "tanulo" && u.Evfolyam == "10" && !KIZART.Contains(u.Email) && (lathato == null || lathato.Contains(u.Email)))
        .OrderBy(u => u.Osztaly).ThenBy(u => u.Csoport).ThenBy(u => u.Nev)
        .Select(u =>
        {
            var h = hon.Ev > 0 ? db.CalcHaviJegy(u.Email, hon.Ev, hon.Honap) : null;
            return new
            {
                email = u.Email, nev = u.Nev, osztaly = u.Osztaly, csoport = u.Csoport,
                pythonSzint = db.GetTudasPython(u.Email),
                bootstrapTudja = db.GetTudasBootstrap(u.Email),
                honap = h == null ? (int?)null : h.Honap,
                jegy = h?.Jegy, pythonKesz = h?.PythonKesz, pythonKell = h?.PythonKell,
                webKesz = h?.WebKesz, webKell = h?.WebKell, pluszPont = h?.PluszPont, pluszKell = h?.PluszKell,
                szorgalmiJelolt = h?.SzorgalmiJelolt
            };
        }).ToList();
    return Results.Ok(lista);
});

// Tudásszint beállítása egy vagy több tanulónak — POST /api/oktato/tudasszint
app.MapPost("/api/oktato/tudasszint", (HttpContext ctx, TudasszintRequest req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (req.Emails == null || req.Emails.Count == 0 || req.Emails.Count > 500)
        return Results.BadRequest(new { error = "emails hiányzik" });
    if (req.PythonSzint is not null && req.PythonSzint is not (0 or 8 or 14 or 18))
        return Results.BadRequest(new { error = "pythonSzint: 0, 8, 14 vagy 18" });
    if (req.Bootstrap is not null && req.Bootstrap is not ("igen" or "nem"))
        return Results.BadRequest(new { error = "bootstrap: igen vagy nem" });
    foreach (var raw in req.Emails)
    {
        var em = NormalizeSchoolEmail(raw);
        if (string.IsNullOrEmpty(em)) continue;
        if (req.PythonSzint is int ps) db.SetUserState(em, "tudas_python", ps.ToString());
        if (req.Bootstrap is string bs) db.SetUserState(em, "tudas_bootstrap", bs);
    }
    return Results.Ok(new { success = true, db = req.Emails.Count });
});

// Tanár módosít / véglegesít — PATCH /api/havijegy/{id}
app.MapPatch("/api/havijegy/{id}", (int id, HaviJegyPatchRequest req, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var ok = db.PatchHaviJegy(id, req.Jegy, req.SzorgalmiJegyDb, req.Veglegesitve, null, req.TanariMegjegyzes);
    return ok ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Vizsga becslések összesítő (oktató) — GET /api/vizsga-becslések
app.MapGet("/api/vizsga-becslések", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    return Results.Ok(db.GetVizsgaBecslések());
});

// Saját aznapi progress bejegyzések cél-hónapjának tömeges frissítése — PATCH /api/progress/cel-honap-mai
app.MapPatch("/api/progress/cel-honap-mai", async (HttpContext ctx, Database db) =>
{
    var (valid, email, _) = InspectAuthContext(ctx);
    if (!valid || string.IsNullOrEmpty(email)) return Results.Unauthorized();
    using var reader = new StreamReader(ctx.Request.Body);
    var body = await reader.ReadToEndAsync();
    var doc  = JsonDocument.Parse(body).RootElement;
    if (!doc.TryGetProperty("celHonap", out var chEl)) return Results.BadRequest(new { error = "celHonap szükséges" });
    var celHonap = chEl.GetInt32();
    if (celHonap < 3 || celHonap > 5) return Results.BadRequest(new { error = "celHonap 3-5 lehet" });
    var db_count = db.SetProgressCelHonapMai(email, celHonap);
    return Results.Ok(new { success = true, updated = db_count });
});

// Progress bejegyzés cél-hónapjának mentése — PATCH /api/progress/cel-honap
app.MapPatch("/api/progress/cel-honap", async (HttpContext ctx, Database db) =>
{
    var (valid, email, _) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    using var reader = new StreamReader(ctx.Request.Body);
    var body = await reader.ReadToEndAsync();
    var doc  = JsonDocument.Parse(body).RootElement;
    if (!doc.TryGetProperty("progressId", out var pidEl) || !doc.TryGetProperty("celHonap", out var chEl))
        return Results.BadRequest(new { error = "progressId és celHonap szükséges" });
    var progressId = pidEl.GetInt32();
    var celHonap   = chEl.GetInt32();
    if (celHonap < 3 || celHonap > 5) return Results.BadRequest(new { error = "celHonap 3-5 lehet" });
    var ok = db.SetProgressCelHonap(progressId, email, celHonap);
    return ok ? Results.Ok(new { success = true }) : NincsJog();
});

// ── Groq AI proxy (tanárnak) ──────────────────────────────────────────────────
app.MapPost("/api/ai/pontozas", async (HttpContext ctx) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();

    var groqKey = Environment.GetEnvironmentVariable("GROQ_API_KEY") ?? "";
    if (string.IsNullOrWhiteSpace(groqKey))
        return Results.BadRequest(new { error = "GROQ_API_KEY nincs beállítva a szerveren. Állítsd be Railway Variables-ben!" });

    using var reader = new StreamReader(ctx.Request.Body);
    var reqBody = await reader.ReadToEndAsync();

    // A frontend {prompt: "..."} formátumban küldi
    string promptText;
    try {
        var doc = JsonDocument.Parse(reqBody).RootElement;
        promptText = doc.GetProperty("prompt").GetString() ?? "";
    } catch {
        return Results.BadRequest(new { error = "Hibás kérés formátum" });
    }

    var payload = System.Text.Json.JsonSerializer.Serialize(new {
        model    = "llama-3.1-8b-instant",
        messages = new[] { new { role = "user", content = promptText } },
        max_tokens       = 1500,
        temperature      = 0.3
    });

    using var http = new HttpClient();
    http.DefaultRequestHeaders.Add("Authorization", $"Bearer {groqKey}");
    var resp = await http.PostAsync(
        "https://api.groq.com/openai/v1/chat/completions",
        new StringContent(payload, System.Text.Encoding.UTF8, "application/json"));
    var respBody = await resp.Content.ReadAsStringAsync();

    if (!resp.IsSuccessStatusCode)
        return Results.BadRequest(new { error = $"Groq hiba ({(int)resp.StatusCode}): {respBody}" });

    // Kinyerjük a szöveges választ
    var respDoc = JsonDocument.Parse(respBody).RootElement;
    var text = respDoc.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? "";
    return Results.Ok(new { text });
});


// ══════════════════════════════════════════════════════════════════════════════
// IKT projektmunka beadás (9. évfolyam, pl. „Témaoldal”)
// Tanulónként és feladatonként egy beadás; a fájlok az adatbázisban.
// A tanulói HTML az API eredetén csak „Content-Security-Policy: sandbox” mögött jelenik meg
// (szkript nem fut, az oldal eredete átlátszatlan). Az előnézet aláírt, lejáró linken megy,
// hogy a relatív css/img hivatkozások is betöltsenek (ezek nem küldenek Authorization fejlécet).
// ══════════════════════════════════════════════════════════════════════════════

const int IktMaxFajl = 12;
const long IktMaxMeret = 3 * 1024 * 1024;
var iktMime = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
{
    [".html"] = "text/html; charset=utf-8", [".css"] = "text/css; charset=utf-8",
    [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".png"] = "image/png",
    [".gif"] = "image/gif", [".webp"] = "image/webp",
};

static string? IktTisztaFajlnev(string? raw)
{
    if (string.IsNullOrWhiteSpace(raw)) return null;
    var nev = raw.Replace('\\', '/');
    nev = nev[(nev.LastIndexOf('/') + 1)..].Trim();
    if (nev.Length == 0 || nev.Length > 100 || nev.StartsWith('.')) return null;
    if (!Regex.IsMatch(nev, @"^[\p{L}\p{M}\p{N} ._()\-]+$")) return null;
    return nev;
}

// Képeknél a fájl eleje is egyezzen a kiterjesztéssel (ne lehessen pl. HTML-t .png-nek álcázni).
static bool IktKepRendben(string ext, byte[] b)
{
    bool Kezd(params byte[] m) => b.Length >= m.Length && b.AsSpan(0, m.Length).SequenceEqual(m);
    return ext.ToLowerInvariant() switch
    {
        ".jpg" or ".jpeg" => Kezd(0xFF, 0xD8, 0xFF),
        ".png" => Kezd(0x89, 0x50, 0x4E, 0x47),
        ".gif" => Kezd(0x47, 0x49, 0x46, 0x38),
        ".webp" => b.Length >= 12 && Kezd(0x52, 0x49, 0x46, 0x46) && b[8] == 0x57 && b[9] == 0x45 && b[10] == 0x42 && b[11] == 0x50,
        _ => true,
    };
}

static bool IktErvenyesFeladat(string? f) => !string.IsNullOrEmpty(f) && Regex.IsMatch(f, "^[a-z0-9_-]{1,40}$");
static bool IktErvenyesGithubUrl(string u) =>
    u.Length <= 300 && Regex.IsMatch(u, @"^https://[a-z0-9-]+\.github\.io(/[A-Za-z0-9._~%/\-]*)?$", RegexOptions.IgnoreCase);

string IktAlairas(int id, long exp)
{
    using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secretKey));
    return Convert.ToBase64String(hmac.ComputeHash(Encoding.UTF8.GetBytes($"ikt-elonezet|{id}|{exp}")))
        .TrimEnd('=').Replace('+', '-').Replace('/', '_');
}

string IktElonezetToken(int id)
{
    var exp = DateTimeOffset.UtcNow.AddHours(12).ToUnixTimeSeconds();
    return $"{exp}-{IktAlairas(id, exp)}";
}

bool IktElonezetTokenJo(int id, string tok)
{
    var kot = tok.IndexOf('-');
    if (kot <= 0 || !long.TryParse(tok[..kot], out var exp)) return false;
    if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() > exp) return false;
    return CryptographicOperations.FixedTimeEquals(
        Encoding.ASCII.GetBytes(IktAlairas(id, exp)), Encoding.ASCII.GetBytes(tok[(kot + 1)..]));
}

// Ki adhat be? 9. évfolyamos tanuló, és kipróbálásra oktató (Teszt Elek a tanári tokennel).
(bool Ok, IResult? Hiba, string Email, string? Nev, string? Osztaly, string? Csoport) IktBeado(HttpContext ctx, Database db)
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return (false, Results.Unauthorized(), "", null, null, null);
    var user = db.GetUserByEmail(identity);
    if (IsPrivilegedRole(role))
        return (true, null, identity, user != null ? $"{user.Vezeteknev} {user.Keresztnev}" : identity, user?.Osztaly, user?.Csoport);
    if (role != "tanulo" || user == null || user.Evfolyam != "9")
        return (false, Results.Json(new { error = "Ez a beadás a 9. évfolyamnak szól." }, statusCode: 403), "", null, null, null);
    return (true, null, user.Email, $"{user.Vezeteknev} {user.Keresztnev}",
        $"{user.Evfolyam}{user.Osztaly}", user.Csoport);
}

object IktBeadasValasz(IktBeadasInfo b) => new
{
    b.Id, b.Email, b.Nev, b.Osztaly, b.Csoport, b.Feladat, b.GithubUrl, b.CreatedAt, b.UpdatedAt,
    fajlok = b.Fajlok.Select(f => new { f.Fajlnev, f.Mime, f.Meret }),
    elonezet = $"/api/ikt/elonezet/{b.Id}/{IktElonezetToken(b.Id)}/",
    visszajelzes = db.GetIktVisszajelzes(b.Id),
    ertekeles = db.GetIktErtekeles(b.Id),
};

IResult IktFajlKuldes(HttpContext ctx, (string Mime, byte[] Tartalom) f)
{
    ctx.Response.Headers["Content-Security-Policy"] = "sandbox";
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["Cache-Control"] = "private, no-store";
    return Results.Bytes(f.Tartalom, f.Mime);
}

// Beadás (multipart): fájlok és/vagy github_url, feladat — POST /api/ikt/beadas
app.MapPost("/api/ikt/beadas", async (HttpContext ctx, Database db) =>
{
    var be = IktBeado(ctx, db);
    if (!be.Ok) return be.Hiba!;
    var meretFeature = ctx.Features.Get<Microsoft.AspNetCore.Http.Features.IHttpMaxRequestBodySizeFeature>();
    if (meretFeature != null && !meretFeature.IsReadOnly) meretFeature.MaxRequestBodySize = IktMaxFajl * IktMaxMeret + 1024 * 1024;
    if (!ctx.Request.HasFormContentType) return Results.BadRequest(new { error = "Hibás kérés." });
    IFormCollection form;
    try { form = await ctx.Request.ReadFormAsync(); }
    catch { return Results.BadRequest(new { error = "A feltöltés túl nagy vagy hibás." }); }

    var feladat = (form["feladat"].FirstOrDefault() ?? "").Trim().ToLowerInvariant();
    if (!IktErvenyesFeladat(feladat)) return Results.BadRequest(new { error = "Érvénytelen feladat." });
    // Szorgalmi témaoldal: csak a kötelező beadás után, és nem a saját kapott témával.
    var szorg = Regex.Match(feladat, @"^szorgalmi-(\d{1,2})$");
    if (feladat.StartsWith("szorgalmi"))
    {
        if (!szorg.Success || !int.TryParse(szorg.Groups[1].Value, out var ssz) || ssz < 1 || ssz > 35)
            return Results.BadRequest(new { error = "Érvénytelen szorgalmi téma." });
        // A kötelező Témaoldal beadva: Témaoldal-beadás, vagy a Weboldalam oldalon beküldött github.io link
        // (aki a Témaoldalt órán, a GitHubon készítette el). Az oktató / Teszt Elek kipróbálhatja.
        var (_, _, beSzerep) = InspectAuthContext(ctx);
        var kotelezo = db.GetIktBeadasSajat(be.Email, "temaoldal");
        var weboldalLink = db.GetIktBeadasSajat(be.Email, "weboldal");
        var vanKotelezo = kotelezo != null || (weboldalLink != null && !string.IsNullOrEmpty(weboldalLink.GithubUrl));
        if (!vanKotelezo && !IsPrivilegedRole(beSzerep))
            return Results.BadRequest(new { error = "Szorgalmi témát a kötelező Témaoldal beadása után adhatsz be." });
        // A saját (sorsolt) téma csak a Témaoldal-beadásnál ismert; a Weboldalam-linkes tanulónál nem sorsolunk.
        if (kotelezo != null)
        {
            var sajatTema = db.GetOrAssignIktTema(be.Email, be.Nev, be.Osztaly, be.Csoport, "temaoldal", 35);
            if (sajatTema.TemaSorszam == ssz)
                return Results.BadRequest(new { error = "Ez a kötelező témád – szorgalmiként egy másikat válassz." });
        }
    }
    var url = (form["github_url"].FirstOrDefault() ?? "").Trim();
    if (url.Length > 0 && !IktErvenyesGithubUrl(url))
        return Results.BadRequest(new { error = "A link csak https://….github.io/… cím lehet." });

    if (form.Files.Count > IktMaxFajl) return Results.BadRequest(new { error = $"Legfeljebb {IktMaxFajl} fájlt adhatsz be." });
    var fajlok = new List<IktFajlUj>();
    foreach (var file in form.Files)
    {
        var nev = IktTisztaFajlnev(file.FileName);
        if (nev == null) return Results.BadRequest(new { error = "Érvénytelen fájlnév." });
        var ext = Path.GetExtension(nev);
        if (!iktMime.TryGetValue(ext, out var mime))
            return Results.BadRequest(new { error = $"Ez a fájl nem tölthető fel: {nev} (csak .html, .css, .jpg, .jpeg, .png, .gif, .webp)." });
        if (file.Length == 0) return Results.BadRequest(new { error = $"Üres fájl: {nev}" });
        if (file.Length > IktMaxMeret) return Results.BadRequest(new { error = $"Túl nagy fájl: {nev} (legfeljebb 3 MB)." });
        using var ms = new MemoryStream();
        await file.CopyToAsync(ms);
        var bytes = ms.ToArray();
        if (!IktKepRendben(ext, bytes)) return Results.BadRequest(new { error = $"A fájl nem valódi kép: {nev}" });
        fajlok.RemoveAll(f => f.Fajlnev.Equals(nev, StringComparison.OrdinalIgnoreCase));
        fajlok.Add(new IktFajlUj(nev, mime, bytes));
    }
    if (fajlok.Count == 0 && url.Length == 0)
        return Results.BadRequest(new { error = "Válassz ki fájlokat, vagy add meg a github.io címedet." });

    var id = db.SaveIktBeadas(be.Email, be.Nev, be.Osztaly, be.Csoport, feladat, url.Length > 0 ? url : null, fajlok);
    return Results.Ok(IktBeadasValasz(db.GetIktBeadas(id)!));
}).RequireRateLimiting("auth");

// A tanuló saját beadása — GET /api/ikt/beadas/sajat?feladat=temaoldal
app.MapGet("/api/ikt/beadas/sajat", (HttpContext ctx, string? feladat, string? nemolvas, Database db) =>
{
    var be = IktBeado(ctx, db);
    if (!be.Ok) return be.Hiba!;
    var f = (feladat ?? "").Trim().ToLowerInvariant();
    if (!IktErvenyesFeladat(f)) return Results.BadRequest(new { error = "Érvénytelen feladat." });
    var b = db.GetIktBeadasSajat(be.Email, f);
    if (b == null) return Results.Ok(new { beadas = (object?)null });
    var valasz = IktBeadasValasz(b);
    // A tanuló megnyitotta a saját beadását: a visszajelzés innentől „elolvasta”.
    // nemolvas=1: csak az állapotot kérdezi (pl.: a Témaoldal beadás-része), a visszajelzést nem mutatja – nem jelöljük olvasottnak.
    if (nemolvas != "1" && db.GetIktVisszajelzes(b.Id) != null) db.MarkIktVisszajelzesOlvasva(b.Id);
    return Results.Ok(new { beadas = valasz });
});

// Tanári visszajelzés egy beadásra (oktató) — PUT /api/ikt/beadas/{id}/visszajelzes  { szoveg }
app.MapPut("/api/ikt/beadas/{id:int}/visszajelzes", (int id, HttpContext ctx, IktVisszajelzesKeres req, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid || !IsPrivilegedRole(role)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var vb = db.GetIktBeadas(id);
    if (vb == null) return Results.NotFound();
    if (!LathatoTanulo(ctx, vb.Email)) return NincsJog();
    var szoveg = (req.Szoveg ?? "").Replace("\r\n", "\n").Trim();
    if (szoveg.Length == 0) return Results.BadRequest(new { error = "Üres visszajelzés." });
    if (szoveg.Length > 4000) return Results.BadRequest(new { error = "A visszajelzés legfeljebb 4000 karakter lehet." });
    db.SaveIktVisszajelzes(id, szoveg, identity);
    return Results.Ok(new { visszajelzes = db.GetIktVisszajelzes(id) });
});

// A tanár végleges pontozása (oktató) — PUT /api/ikt/beadas/{id}/ertekeles  { pontok: [szempontonként egész] }
// A gépi előellenőrzés csak tájékoztató; a tanuló ezt látja véglegesként. A kötelező Témaoldalnál jegy is (ponthatárok), a szorgalminál csak pont.
app.MapPut("/api/ikt/beadas/{id:int}/ertekeles", (int id, HttpContext ctx, IktErtekelesKeres req, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid || !IsPrivilegedRole(role)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var eb = db.GetIktBeadas(id);
    if (eb == null) return Results.NotFound();
    if (!LathatoTanulo(ctx, eb.Email)) return NincsJog();
    var max = Database.IktPontozoMax;
    var p = req.Pontok;
    if (p == null || p.Length != max.Length) return Results.BadRequest(new { error = "Minden szempontnál adj meg pontot." });
    for (int i = 0; i < max.Length; i++)
        if (p[i] < 0 || p[i] > max[i]) return Results.BadRequest(new { error = $"A(z) {i + 1}. szempont pontja 0 és {max[i]} között lehet." });
    var osszes = p.Sum();
    int? jegy = eb.Feladat.StartsWith("szorgalmi") ? null : Database.IktJegy(osszes);   // a Weboldalam-linkes beadás is kötelező
    db.SaveIktErtekeles(id, System.Text.Json.JsonSerializer.Serialize(p), osszes, jegy, identity);
    return Results.Ok(new { ertekeles = db.GetIktErtekeles(id) });
});

// Vezetett tanmenet: a tanuló saját jelzései (alkalmanként: kész / nem értem + megjegyzés) — GET /api/ikt/teendo/sajat
app.MapGet("/api/ikt/teendo/sajat", (HttpContext ctx, Database db) =>
{
    var be = IktBeado(ctx, db);
    if (!be.Ok) return be.Hiba!;
    return Results.Ok(new { teendok = db.GetIktTeendok(be.Email).Select(t => new { t.Alkalom, t.Allapot, t.Megjegyzes, t.UpdatedAt }) });
});

// Jelzés mentése — PUT /api/ikt/teendo/{alkalom}  { allapot: "kesz" | "nemertem" | "", megjegyzes }
app.MapPut("/api/ikt/teendo/{alkalom:int}", (int alkalom, HttpContext ctx, IktTeendoKeres req, Database db) =>
{
    var be = IktBeado(ctx, db);
    if (!be.Ok) return be.Hiba!;
    if (alkalom < 1 || alkalom > 30) return Results.BadRequest(new { error = "Érvénytelen alkalom." });
    var allapot = (req.Allapot ?? "").Trim().ToLowerInvariant();
    if (allapot != "" && !Database.IktTeendoAllapotok.Contains(allapot)) return Results.BadRequest(new { error = "Érvénytelen állapot." });
    var megj = (req.Megjegyzes ?? "").Trim();
    if (megj.Length > 500) return Results.BadRequest(new { error = "A megjegyzés legfeljebb 500 karakter lehet." });
    db.SaveIktTeendo(be.Email, be.Nev, be.Osztaly, be.Csoport, alkalom, allapot, megj);
    return Results.Ok(new { ok = true });
}).RequireRateLimiting("auth");

// Vezetett tanmenet áttekintés (oktató) — GET /api/ikt/teendok
app.MapGet("/api/ikt/teendok", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var l = LathatoTanulok(ctx);
    return Results.Ok(new { teendok = db.GetIktTeendok().Where(t => l == null || l.Contains(t.Email)) });
});

// A tanuló saját szorgalmi témaoldalai — GET /api/ikt/szorgalmi/sajat
app.MapGet("/api/ikt/szorgalmi/sajat", (HttpContext ctx, Database db) =>
{
    var be = IktBeado(ctx, db);
    if (!be.Ok) return be.Hiba!;
    // A Szorgalmi kártya a saját munkát a nézegetőben is megnyitja (fájlok, előnézet, visszajelzés), ezért a teljes beadás kell.
    var lista = db.GetIktSzorgalmiSajat(be.Email);
    var valasz = lista.Select(IktBeadasValasz).ToList();
    foreach (var b in lista) if (db.GetIktVisszajelzes(b.Id) != null) db.MarkIktVisszajelzesOlvasva(b.Id);
    return Results.Ok(new { beadasok = valasz });
});

// Szorgalmi témaoldalak (oktató) — GET /api/ikt/szorgalmi
app.MapGet("/api/ikt/szorgalmi", (HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var l = LathatoTanulok(ctx);
    return Results.Ok(new { beadasok = db.GetIktSzorgalmiBeadasok().Where(b => l == null || l.Contains(b.Email)).Select(IktBeadasValasz) });
});

// A tanuló github.io weboldal-linkjének tanári megadása / módosítása (oktató, ikt jog, látható tanuló)
// — PUT /api/ikt/tanulo/weboldal  { email, url }
// A tanuló belépése nélkül (pl.: elfelejtett jelszó). A meglévő beadás fájljai, visszajelzése, értékelése megmarad,
// csak a link változik (SaveIktBeadas fájlok nélkül a fájlokat nem érinti).
app.MapPut("/api/ikt/tanulo/weboldal", (HttpContext ctx, IktTanariLinkKeres req, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var email = (req.Email ?? "").Trim().ToLowerInvariant();
    if (email.Length == 0) return Results.BadRequest(new { error = "Hiányzik a tanuló." });
    if (!LathatoTanulo(ctx, email)) return NincsJog();
    var user = db.GetUserByEmail(email);
    if (user == null || user.Szerep != "tanulo") return Results.NotFound(new { error = "Nincs ilyen tanuló." });
    var url = (req.Url ?? "").Trim();
    if (!IktErvenyesGithubUrl(url)) return Results.BadRequest(new { error = "A link csak https://….github.io/… cím lehet." });
    var id = db.SaveIktBeadas(user.Email, $"{user.Vezeteknev} {user.Keresztnev}", $"{user.Evfolyam}{user.Osztaly}", user.Csoport,
        "weboldal", url, new List<IktFajlUj>());
    return Results.Ok(new { beadas = IktBeadasValasz(db.GetIktBeadas(id)!) });
}).RequireRateLimiting("auth");

// Oktatói lista — GET /api/ikt/beadasok?feladat=temaoldal
app.MapGet("/api/ikt/beadasok", (HttpContext ctx, string? feladat, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var f = (feladat ?? "").Trim().ToLowerInvariant();
    if (!IktErvenyesFeladat(f)) return Results.BadRequest(new { error = "Érvénytelen feladat." });
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var l = LathatoTanulok(ctx);
    return Results.Ok(new { beadasok = db.GetIktBeadasok(f).Where(b => l == null || l.Contains(b.Email)).Select(IktBeadasValasz) });
});

// Egy fájl (oktató vagy a tulajdonos, Authorization fejléccel) — GET /api/ikt/beadas/{id}/fajl/{fajlnev}
app.MapGet("/api/ikt/beadas/{id:int}/fajl/{fajlnev}", (int id, string fajlnev, HttpContext ctx, Database db) =>
{
    var (valid, identity, role) = InspectAuthContext(ctx);
    if (!valid) return Results.Unauthorized();
    var b = db.GetIktBeadas(id);
    if (b == null) return Results.NotFound();
    if (!IsSelfOrPrivileged(identity, role, b.Email)) return Results.Json(new { error = "Nincs jogosultság." }, statusCode: 403);
    var nev = IktTisztaFajlnev(Uri.UnescapeDataString(fajlnev));
    var f = nev == null ? null : db.GetIktFajl(id, nev);
    return f == null ? Results.NotFound() : IktFajlKuldes(ctx, f.Value);
});

// Témasorsolás: a feladatonkénti témák száma (Témaoldal: 35 téma).
var iktTemaDb = new Dictionary<string, int> { ["temaoldal"] = 35 };

// A tanuló témája (ha még nincs, a rendszer kisorsolja; cserélni nem lehet) — GET /api/ikt/tema?feladat=temaoldal
app.MapGet("/api/ikt/tema", (HttpContext ctx, string? feladat, string? csak, Database db) =>
{
    var be = IktBeado(ctx, db);
    if (!be.Ok) return be.Hiba!;
    var f = (feladat ?? "").Trim().ToLowerInvariant();
    if (!iktTemaDb.TryGetValue(f, out var db35)) return Results.BadRequest(new { error = "Érvénytelen feladat." });
    // csak=1: csak lekérdezi a már kiosztott témát (pl.: a Szorgalmi kártya), nem sorsol újat.
    if (csak == "1")
    {
        var m = db.GetIktTemaSajat(be.Email, f);
        return Results.Ok(new { temaSorszam = m?.TemaSorszam, CreatedAt = m?.CreatedAt });
    }
    var t = db.GetOrAssignIktTema(be.Email, be.Nev, be.Osztaly, be.Csoport, f, db35);
    return Results.Ok(new { temaSorszam = t.TemaSorszam, t.CreatedAt });
});

// Kiosztott témák (oktató) — GET /api/ikt/temak?feladat=temaoldal
app.MapGet("/api/ikt/temak", (HttpContext ctx, string? feladat, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    var f = (feladat ?? "").Trim().ToLowerInvariant();
    if (!IktErvenyesFeladat(f)) return Results.BadRequest(new { error = "Érvénytelen feladat." });
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var l = LathatoTanulok(ctx);
    return Results.Ok(new { temak = db.GetIktTemak(f).Where(t => l == null || l.Contains(t.Email)).ToList() });
});

// Egy tanuló témájának törlése (a következő megnyitáskor új témát sorsol) — DELETE /api/ikt/tema/{id}
app.MapDelete("/api/ikt/tema/{id:int}", (int id, HttpContext ctx, Database db) =>
{
    if (!ValidateOktato(ctx)) return Results.Unauthorized();
    if (!OktatoJog(ctx, "ikt")) return NincsJog();
    var l = LathatoTanulok(ctx);
    if (l != null && !db.GetIktTemak("temaoldal").Any(t => t.Id == id && l.Contains(t.Email))) return NincsJog();
    return db.DeleteIktTema(id) ? Results.Ok(new { success = true }) : Results.NotFound();
});

// Előnézet aláírt linken: a relatív útvonal (pl. css/style.css, img/x.jpg) a fájlnévre képeződik le.
// GET /api/ikt/elonezet/{id}/{token}/{**utvonal}
app.MapGet("/api/ikt/elonezet/{id:int}/{tok}/{**utvonal}", (int id, string tok, string? utvonal, HttpContext ctx, Database db) =>
{
    if (!IktElonezetTokenJo(id, tok)) return Results.NotFound();
    var u = Uri.UnescapeDataString(utvonal ?? "");
    var nev = string.IsNullOrWhiteSpace(u) || u.EndsWith('/') ? "index.html" : IktTisztaFajlnev(u);
    var f = nev == null ? null : db.GetIktFajl(id, nev);
    return f == null ? Results.NotFound() : IktFajlKuldes(ctx, f.Value);
});

var port = Environment.GetEnvironmentVariable("PORT") ?? "8080";
app.Run($"http://0.0.0.0:{port}");

// Extra record a jelszócsere endpoint-hoz
namespace KandoTest
{
    public record ChangePasswordRequest(string Username, string OldPassword, string NewPassword);
    public record IktVisszajelzesKeres(string? Szoveg);
    public record IktTanariLinkKeres(string? Email, string? Url);
    public record IktTeendoKeres(string? Allapot, string? Megjegyzes);
    public record IktErtekelesKeres(int[]? Pontok);
    public record DeleteAccountRequest(string Email, string Jelszo);
    public record ResetPasswordRequest(string Email, string NewPassword);
    public record UpdateUserRequest(string Vezeteknev, string Keresztnev, string? Csoport, string? Evfolyam, string? Osztaly);
    public record PasswordResetRequestInput(string Email, string Nev, string? Osztaly, string? Csoport);
    public record GenerateResetCodeRequest(string Email);
    public record ResetWithCodeRequest(string Email, string Code, string NewPassword);
    public record SaveMegoldasRequest(string FeladatId, string Solution, string Hint1, string Hint2, string Hint3);
}
