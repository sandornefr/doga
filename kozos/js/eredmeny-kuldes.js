/* A megoldás eredményétől elkülönített, nyugtázott küldés.
   opciok (elhagyható, a régi ötparaméteres hívás változatlan):
     siker(valasz)  – a nyugtázott küldés után fut; ha szöveget vagy DOM-elemet ad, az a „Elküldve.” sor után kerül
     hiba           – szöveg a sikertelen küldés sora után (pl.: mit tegyen a tanuló, ha az újrapróbálás sem megy)
     fut(igen)      – egy-egy küldési kísérlet elején true-val, a végén false-szal hívódik (folyamatban lévő küldés számlálása) */
(function () {
    function kuld(container, url, payload, token, nyugta, opciok) {
        const op = opciok || {};
        const state = document.createElement('span');
        state.setAttribute('role', 'status');
        const retry = document.createElement('button');
        retry.type = 'button';
        retry.textContent = 'Újrapróbálom';
        retry.style.marginInlineStart = '0.5rem';
        retry.hidden = true;
        container.replaceChildren(state, retry);

        const body = JSON.stringify({ ...payload, submissionKey: crypto.randomUUID() });
        const headers = { 'Content-Type': 'application/json' };
        if (token) headers.Authorization = 'Bearer ' + token;
        let attempts = 0;
        let pending = false;
        let accepted = false;
        const maxAttempts = 3;

        function kiegeszit(extra) {
            if (extra == null || extra === '') return;
            state.append(' ');
            state.append(extra);
        }

        async function send() {
            if (pending || accepted || attempts >= maxAttempts) return;
            pending = true;
            attempts++;
            retry.hidden = true;
            state.textContent = 'Eredmény küldése…';
            if (op.fut) op.fut(true);
            let retryable = true;
            try {
                let valasz;
                try {
                    const response = await fetch(url, {
                        method: 'POST', headers, body, signal: AbortSignal.timeout(12000)
                    });
                    if (!response.ok) {
                        retryable = [408, 425, 429].includes(response.status) || response.status >= 500;
                        throw new Error();
                    }
                    valasz = await response.json();
                    if (!nyugta(valasz)) throw new Error();
                } catch {
                    retry.hidden = !retryable || attempts >= maxAttempts;
                    state.textContent = 'Az eredmény elküldését még nem igazolta vissza a szerver.';
                    if (op.hiba) kiegeszit(op.hiba);
                    return;
                }
                accepted = true;
                state.textContent = 'Elküldve. A szerver visszaigazolta az eredményt.';
                // a hívó saját utómunkája (pl.: lista frissítése) nem fordíthatja vissza a nyugtázott állapotot
                if (op.siker) { try { kiegeszit(op.siker(valasz)); } catch { /* a küldés ettől még sikeres */ } }
            } finally {
                pending = false;
                if (op.fut) op.fut(false);
            }
        }

        retry.onclick = send;
        return send();
    }

    window.KandoEredmeny = { kuld };
})();
