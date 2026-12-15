// Endereço da página: só horadatv.com serve os arquivos. Qualquer outro nome que chegue a este Worker (o endereço
// antigo no workers.dev e o www) recebe 301 para o mesmo caminho em https://horadatv.com. O navegador mantém o
// trecho depois do # no redirecionamento. Os arquivos saem pelo ASSETS, com os cabeçalhos do _headers.
const CANONICO = 'horadatv.com';

/** Para onde mandar o pedido: null quando o endereço já é o certo, ou a URL absoluta do redirecionamento. */
function destino(endereco) {
  const u = new URL(endereco);
  if (u.protocol === 'https:' && u.hostname === CANONICO && u.port === '') return null;
  return `https://${CANONICO}${u.pathname}${u.search}`;
}

// Só o fetch é handler; destino fica no objeto para o teste (o runtime recusa exportação nomeada que não seja handler).
export default {
  destino,
  async fetch(request, env) {
    const para = destino(request.url);
    if (para === null) return env.ASSETS.fetch(request);
    return new Response(null, {
      status: 301,
      headers: {
        Location: para,
        // Cache curto: se for preciso voltar atrás, o navegador esquece o 301 em minutos.
        'Cache-Control': 'public, max-age=300',
        'Referrer-Policy': 'no-referrer',
        // O .com não está na lista de HSTS embutida nos navegadores (o .dev estava). Sem includeSubDomains nem preload.
        'Strict-Transport-Security': 'max-age=31536000',
      },
    });
  },
};
