import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ContatoPage from '@/app/contato/page';
import { CONTACT_LINKS, CV, CV_EN, EMAIL } from '@/content/contact';
import { caminhoDoArquivo } from '../helpers/next-image';

/**
 * `/contato`: **simples, porque o objetivo é ser alcançável, não converter**
 * — e-mail em texto copiável, LinkedIn, GitHub e o CV em PDF. Sem os dois
 * caminhos ("tenho uma vaga" / "tenho um projeto"), que pressupunham venda
 * ativa.
 *
 * O que este arquivo mede é que a triagem não volte, e que o CV não suma com
 * ela. O CV é o ponto: ele vivia **dentro** da caixa "Tenho uma vaga", e tirar
 * a bifurcação sem cuidado o levaria junto — ele é um dos quatro canais da
 * página, sem qualificar para quem.
 */
const renderPagina = () => render(<ContatoPage />);

describe('/contato — os quatro canais', () => {
  it('tem um h1 só, e nenhum título de triagem abaixo dele', () => {
    renderPagina();
    const h1 = screen.getAllByRole('heading', { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0]).toHaveTextContent('Contato');

    // A página encolheu: não há mais seção nenhuma. A lista de canais É a
    // página, e o "De qualquer forma" que existia aqui só fazia sentido como
    // escape de uma triagem que não existe mais.
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([]);
  });

  it('lista os quatro canais na ordem: e-mail, LinkedIn, GitHub, CV', () => {
    renderPagina();
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      `mailto:${EMAIL}`,
      'https://www.linkedin.com/in/luiz-dev',
      'https://github.com/FreitasAssis',
      CV.href,
      CV_EN.href,
    ]);
    // E a página mostra exatamente o dado, sem link escrito à mão por cima.
    expect(hrefs).toEqual(
      CONTACT_LINKS.flatMap((l) => (l.alternate ? [l.href, l.alternate.href] : [l.href])),
    );
  });

  it('não bifurca mais em "tenho uma vaga" / "tenho um projeto"', () => {
    const { container } = renderPagina();
    // "Sem os dois caminhos, que pressupunham venda ativa." Se voltarem, é
    // regressão de propósito declarado — não de gosto.
    expect(container.textContent).not.toMatch(/tenho uma vaga|tenho um projeto/i);
    expect(container.textContent).not.toMatch(/escolha o caminho/i);
  });

  it('o e-mail é texto copiável, não a palavra "e-mail"', () => {
    renderPagina();
    // "E-mail em texto copiável": o requisito é que o endereço esteja escrito,
    // e não escondido atrás de um rótulo. Sem botão de copiar — a justificativa
    // (JS, estado, aria-live e caminho de erro para substituir um gesto que o
    // sistema já faz) está em components/ContactLinks.tsx.
    const link = screen.getByRole('link', { name: EMAIL });
    expect(link).toHaveAttribute('href', `mailto:${EMAIL}`);
    expect(link.textContent).toBe(EMAIL);
  });
});

describe('/contato — o CV', () => {
  it('o CV está na página, e não sumiu com a caixa que o hospedava', () => {
    // O CV é um dos quatro canais desta página, sem qualificar para quem. Ele
    // já existiu **só** dentro de "Tenho uma vaga": quem se lesse como cliente
    // nunca via o currículo, e apagar a caixa sem olhar teria apagado o link
    // junto.
    renderPagina();
    const link = screen.getByRole('link', { name: CV.label });
    expect(link).toHaveAttribute('href', CV.href);
    expect(link).toHaveAttribute('download');
  });

  it('o nome do arquivo não carrega data, e os dois arquivos existem no repo', () => {
    // Data no nome envelhece o CV à vista de quem baixa. O endereço datado de
    // antes segue vivo por redirect em `public/_redirects`.
    expect(CV.href).toBe('/cv/luiz-freitas.pdf');
    expect(CV_EN.href).toBe('/cv/luiz-freitas-en.pdf');
    // Link de download quebrado não dá sintoma nenhum num export estático: o
    // build não confere `/public`, e o 404 só aparece pra quem clicou.
    // `process.cwd()` e não `import.meta.url`: sob o Vite o módulo de teste é
    // servido por uma URL que não é o caminho dele no disco, e o `existsSync`
    // sairia falso por motivo errado. O Vitest roda com a raiz do repo.
    for (const { href } of [CV, CV_EN]) {
      expect(existsSync(join(process.cwd(), 'public', href)), href).toBe(true);
    }
  });

  it('a versão em inglês mora no item do CV, marcada como inglês', () => {
    // É o mesmo documento em outra língua, não um quinto canal: os quatro itens
    // da lista continuam quatro.
    renderPagina();
    const link = screen.getByRole('link', { name: CV_EN.label });
    expect(link).toHaveAttribute('href', CV_EN.href);
    expect(link).toHaveAttribute('lang', 'en');
    expect(link).toHaveAttribute('hreflang', 'en');
    expect(link).toHaveAttribute('download');
    expect(link.closest('li')).toBe(screen.getByRole('link', { name: CV.label }).closest('li'));
  });
});

describe('/contato — guardrails de conteúdo', () => {
  it('não tem formulário', () => {
    const { container } = renderPagina();
    // "Some no spam, não dá confirmação, e precisa de backend; mailto: e link
    // direto resolvem melhor." E o site é export estático.
    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('input')).toBeNull();
    expect(container.querySelector('textarea')).toBeNull();
    expect(container.querySelector('button')).toBeNull();
  });

  it('não escreve linguagem de venda nem de urgência', () => {
    const { container } = renderPagina();
    const texto = container.textContent ?? '';
    // Nada de linguagem de venda ou de urgência: sem "disponível para
    // oportunidades", sem CTA agressivo, sem funil. O /contato é onde essa
    // regra é mais fácil de violar sem perceber, porque é a página que mais
    // parece um convite.
    for (const proibido of [
      /dispon[íi]vel para/i,
      /or[çc]amento/i,
      /vamos conversar/i,
      /entre em contato agora/i,
      /soluç(ão|ões)/i,
      /impulsionar/i,
    ]) {
      expect(texto, String(proibido)).not.toMatch(proibido);
    }
  });

  it('não publica telefone nem WhatsApp', () => {
    const { container } = renderPagina();
    // A varredura olha o que a PÁGINA publica, e não uma constante: um
    // `expect(WHATSAPP).toBeNull()` seria tautologia sobre o próprio dado.
    // Número exposto é irreversível — sai de indexador, de print, de
    // encaminhamento —, e se um dia ele entrar, entra como link novo em
    // `CONTACT_LINKS` e este teste falha.
    expect(container.textContent).not.toMatch(/whats\s?app/i);
    const hrefs = Array.from(container.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs.filter((h) => /wa\.me|whatsapp|^tel:/i.test(h ?? ''))).toEqual([]);
  });

  it('põe o retrato em versão pequena, e é o recorte quadrado', () => {
    const { container } = renderPagina();
    const imagens = Array.from(container.querySelectorAll('img'));
    expect(imagens).toHaveLength(1);
    const [retrato] = imagens;

    const largura = Number(retrato.getAttribute('width'));
    const altura = Number(retrato.getAttribute('height'));
    // Quadrado, e não o 4:5 do /sobre. A caixa aqui tem 180px (10rem sobre uma
    // raiz de 18px): num 4:5 o rosto cai para uns 50px de altura, e o recorte
    // quadrado devolve o rosto maior na MESMA largura. Se alguém "unificar" os
    // dois recortes num arquivo só, é aqui que a unificação custa.
    expect(largura).toBe(altura);
    // E as duas dimensões existem: sem elas a caixa não reserva altura nenhuma
    // sob `images.unoptimized`, e a foto abre em 0×0.
    expect(largura).toBeGreaterThan(0);

    const arquivo = caminhoDoArquivo(retrato);
    expect(arquivo).toMatch(/^\/retrato\/.+\.webp$/);
    expect(existsSync(join(process.cwd(), 'public', arquivo))).toBe(true);

    // Alt descritivo, na mesma régua que `lib/projects.ts` aplica aos prints.
    const alt = retrato.getAttribute('alt') ?? '';
    expect(alt.trim().length).toBeGreaterThan(20);
    expect(alt.trim()).not.toMatch(/^(print|screenshot|imagem|foto|retrato)$/i);
  });

  it('o retrato não é lazy — nesta rota ele é o elemento de LCP', () => {
    const { container } = renderPagina();
    const retrato = container.querySelector('img')!;
    // Medido, não presumido: o Lighthouse elege esta foto como LCP (a página
    // tem um título, uma linha e quatro links), reprova `lcp-lazy-loaded` e a
    // performance cai a 94 — abaixo do piso de 95 que o repo mantém. No /sobre é o
    // contrário, e lá o `lazy` fica; ver tests/unit/sobre.test.tsx.
    expect(retrato.getAttribute('loading')).not.toBe('lazy');
    expect(retrato.getAttribute('fetchpriority')).not.toBe('low');
  });

  it('não sobrou buraco de asset na página', () => {
    const { container } = renderPagina();
    // `{{ }}` é a marca de asset que ainda não chegou. Nenhuma sobra aqui.
    expect((container.textContent ?? '').match(/\{\{[^}]*\}\}/g) ?? []).toEqual([]);
  });

  it('não renderiza um <main> próprio — a landmark é do layout', () => {
    const { container } = renderPagina();
    expect(container.querySelector('main')).toBeNull();
  });
});

describe('/contato — sem "voltar ao topo", de propósito', () => {
  it('a página que cabe numa tela não ganha atalho para o topo', () => {
    // A exclusão é decisão registrada, não esquecimento. A home, a `/projetos` e
    // o `/sobre` fecham com o bloco de `components/EndNav.tsx`; esta rota não,
    // porque ela é um título, uma linha e quatro links — um "voltar ao topo"
    // aqui aponta para onde a pessoa já está.
    //
    // É também por isso que o bloco NÃO mora no rodapé, que o poria nas seis
    // rotas de uma vez: a justificativa completa está em components/EndNav.tsx.
    renderPagina();
    expect(screen.queryByRole('link', { name: 'Voltar ao topo' })).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
  });
});
