# Este fork

Fork de [davidarroyo1234/InstagramUnfollowers](https://github.com/davidarroyo1234/InstagramUnfollowers)
com melhorias próprias: busca de contas com poucos seguidores em comum,
português do Brasil como idioma padrão, temas de cor (Dracula como padrão) e outras.

## Usar

Página: **https://caioalexandrebr.github.io/InstagramUnfollowers/**

- **Copy code**: copia o script; cole no console (F12) com o instagram.com aberto.
- **Bookmarklet**: arraste o botão para a barra de favoritos; no instagram.com, um
  clique no favorito já roda o script.

A página se atualiza sozinha a cada push no `master` (workflow
"Build and update pages", em GitHub Actions). Leva uns 2 minutos.

Se um push não publicar: em fork, o GitHub só roda workflows depois que o dono
clica em "I understand my workflows, go ahead and enable them" na aba
[Actions](https://github.com/caioalexandrebr/InstagramUnfollowers/actions)
(precisa estar logado). Para publicar na mão:
`gh workflow run "Build and update pages" -R caioalexandrebr/InstagramUnfollowers`

## Como está montado

| Nome | Aponta para | Uso |
| --- | --- | --- |
| `origin` | `caioalexandrebr/InstagramUnfollowers` | seu fork, onde você dá push |
| `upstream` | `davidarroyo1234/InstagramUnfollowers` | o projeto original, só leitura (push bloqueado) |

- `master` é a versão do fork: o projeto original + as suas melhorias.
- Cada melhoria nova nasce num branch a partir de `master` e volta para `master` com merge.
- `public/index.html` é a página do GitHub Pages. O visual dela (Dracula, pt-BR) entra em commit;
  a linha `const instagramScript = "..."` é preenchida pelo build e não entra (o script de
  sincronização desfaz essa mudança sozinho).

## Trazer as atualizações do projeto original

```bash
bash scripts/sync-upstream.sh
```

O script:

1. Mostra os commits novos do original (ou avisa que está tudo em dia).
2. Faz merge deles no seu `master`.
3. Roda o build para conferir que nada quebrou.
4. Dá push do `master` para o seu fork.
5. Volta para o branch em que você estava.

Ele para antes de enviar qualquer coisa se:

- **Tiver mudança sem commit:** faça commit ou `git stash` antes.
- **Der conflito:** o script lista os arquivos e os passos para resolver.
- **O build quebrar com erro em `src/locales/pt-BR.ts`:** o original criou textos
  novos. Traduza as chaves que o erro aponta e rode de novo.

## Idiomas

- Os textos ficam em `src/utils/i18n.ts` (inglês e espanhol, do original) e em
  `src/locales/pt-BR.ts` (português, deste fork).
- Para um idioma novo: copie `src/locales/pt-BR.ts`, traduza, e registre em
  `Language`, `LANGUAGES` e `dictionaries` no `i18n.ts`.
- O padrão é `DEFAULT_LANGUAGE` em `i18n.ts`. O script abre no idioma salvo; sem
  idioma salvo, no idioma do navegador; se o navegador não for pt, en ou es, em pt-BR.

## Várias contas

Tudo o que é da conta fica separado pelo ID numérico dela (cookie `ds_user_id`),
que não muda mesmo se o @ mudar: lista protegida, análise salva, checagens de
poucos em comum e a pausa quando o Instagram bloqueia. Idioma, tema e os tempos
das configurações são seus e valem para todas as contas.

- A tela inicial mostra de quem são os dados ("dados salvos de @conta"), e a
  lista protegida mostra o @ no título.
- A antiga lista protegida única é copiada para cada conta aberta nos primeiros
  30 dias e depois apagada; dali em diante, conta nova começa vazia.

## Temas

- Escolha em Configurações → Tema. Fica salvo no navegador.
- Paletas em `src/styles/_themes.scss`; lista e padrão (`DEFAULT_THEME`) em `src/utils/theme.ts`.
- O `main.scss` do original não é mexido: o `_themes.scss`, carregado por último,
  troca as cores fixas dele por variáveis. Se o original mudar o CSS e alguma cor
  parar de seguir o tema, o ajuste é nesse arquivo.
- Para um tema novo: copie um bloco `html .iu[data-theme="..."]`, troque as cores,
  some o nome no `@each` do fim do arquivo e registre em `THEMES` (com os textos
  `theme...` em `i18n.ts` e `pt-BR.ts`).

## Mandar uma melhoria para o projeto original

O PR precisa sair do `master` do original, não do seu, senão leva todas as
mudanças do fork juntas:

```bash
git fetch upstream
git checkout -b minha-melhoria upstream/master
```

Faça a mudança, dê push para o seu fork e abra o PR para `davidarroyo1234/InstagramUnfollowers`.
