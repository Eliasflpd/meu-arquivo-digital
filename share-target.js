/* Meu Arquivo Digital — recebe arquivos do "Compartilhar" do Android (Web Share Target).
 * O sistema envia um POST para .../receber com os arquivos; guardamos numa área temporária
 * (Cache Storage, só neste aparelho) e abrimos o app em .../receber para a pessoa escolher a pasta. */
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'POST') return;
  const url = new URL(req.url);
  if (!url.pathname.endsWith('/receber')) return;
  event.respondWith(
    (async () => {
      const scope = self.registration.scope;
      try {
        const form = await req.formData();
        const cache = await caches.open('mad-share-target');
        for (const k of await cache.keys()) await cache.delete(k);
        let i = 0;
        for (const f of form.getAll('arquivos')) {
          if (!(f instanceof File) || !f.size) continue;
          await cache.put(
            new Request(new URL('__recebido/' + i++, scope).href),
            new Response(f, { headers: { 'content-type': f.type || 'application/octet-stream', 'x-nome': encodeURIComponent(f.name || 'arquivo') } }),
          );
        }
        // compartilhou só texto/link: vira um .txt
        const text = [form.get('title'), form.get('text'), form.get('url')].filter(Boolean).join('\n');
        if (!i && text) {
          await cache.put(
            new Request(new URL('__recebido/0', scope).href),
            new Response(new Blob([text], { type: 'text/plain' }), { headers: { 'content-type': 'text/plain', 'x-nome': encodeURIComponent('Texto compartilhado.txt') } }),
          );
          i = 1;
        }
        return Response.redirect(new URL('receber?recebidos=' + i, scope).href, 303);
      } catch (e) {
        return Response.redirect(new URL('receber?erro=1', scope).href, 303);
      }
    })(),
  );
});
