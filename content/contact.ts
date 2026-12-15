/** Os contatos reais, num lugar só: copiar contato é a forma mais silenciosa de
 *  publicar um endereço desatualizado. */

export const EMAIL = 'luiz_dev@outlook.com';
export const GITHUB = 'https://github.com/FreitasAssis';
export const LINKEDIN = 'https://www.linkedin.com/in/luiz-dev';

/**
 * O CV em PDF, gerado a partir de `docs/cv/luiz-freitas.html`.
 *
 * O nome não carrega data: data no nome envelhece o arquivo à vista de quem
 * baixa. Quando for reemitido, sobrescreva o PDF em `public/cv/` no mesmo nome.
 * O endereço datado de antes segue vivo em `public/_redirects`.
 * `tests/unit/contato.test.tsx` confere que o arquivo existe no disco — link de
 * download quebrado não dá sintoma nenhum num build estático.
 */
export const CV = {
  href: '/cv/luiz-freitas.pdf',
  label: 'Baixar o CV em PDF',
  /** Vira o nome do arquivo salvo por quem baixa. */
  filename: 'luiz-freitas.pdf',
} as const;

/**
 * O mesmo CV em inglês, gerado a partir de `docs/cv/luiz-freitas-en.html`. Não é
 * um quinto canal: mora no item do CV, como alternativa dele.
 */
export const CV_EN = {
  href: '/cv/luiz-freitas-en.pdf',
  label: 'English version',
  filename: 'luiz-freitas-en.pdf',
} as const;

export type ContactLink = {
  href: string;
  /** O texto do link. Para e-mail é o endereço por extenso, para ser copiável. */
  label: string;
  external?: boolean;
  download?: boolean;
  /** O mesmo destino em outra língua, no mesmo item da lista. */
  alternate?: { href: string; label: string; lang: string };
};

/**
 * Os quatro canais do `/contato`, **nesta ordem**.
 *
 * Não há telefone nem WhatsApp aqui, e há teste varrendo o DOM da home e do
 * `/contato` por `wa.me`, `tel:` e a palavra "WhatsApp": publicar um número é
 * irreversível. Se um dia entrar, é link novo nesta lista e os dois testes falham.
 */
export const CONTACT_LINKS: readonly ContactLink[] = [
  { href: `mailto:${EMAIL}`, label: EMAIL },
  { href: LINKEDIN, label: 'linkedin.com/in/luiz-dev', external: true },
  { href: GITHUB, label: 'github.com/FreitasAssis', external: true },
  {
    href: CV.href,
    label: CV.label,
    download: true,
    alternate: { href: CV_EN.href, label: CV_EN.label, lang: 'en' },
  },
] as const;
