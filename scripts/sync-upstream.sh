#!/usr/bin/env bash
# Brings the original project's updates into this fork.
#
#   upstream = davidarroyo1234/InstagramUnfollowers (read only)
#   origin   = this fork
#
# Merges upstream/master into master, checks that it still builds, pushes
# master to the fork, then goes back to the branch you were on. See FORK.md.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

# public/index.html is build output: every `npm run build` rewrites it, and it is
# never committed here (the original project blocks it in PRs too).
git restore public/index.html 2>/dev/null || true

if [ -n "$(git status --porcelain)" ]; then
  echo "Há mudanças não commitadas:"
  git status --short
  echo
  echo "Faça commit (ou 'git stash') e rode de novo."
  exit 1
fi

start_branch="$(git branch --show-current)"

echo "Buscando atualizações..."
git fetch --quiet upstream
git fetch --quiet origin

new_commits="$(git rev-list --count master..upstream/master)"
# Left over from a run that stopped at the build (a translation fixed since).
unpushed="$(git rev-list --count origin/master..master)"
if [ "$new_commits" -eq 0 ] && [ "$unpushed" -eq 0 ]; then
  echo "O projeto original não tem nada novo. Seu fork já está em dia."
  exit 0
fi

echo
if [ "$new_commits" -gt 0 ]; then
  echo "O projeto original tem $new_commits commit(s) novo(s):"
  git log --oneline --no-decorate master..upstream/master
else
  echo "Nada novo no original, mas seu master tem $unpushed commit(s) que ainda não foram para o fork."
fi
echo

git checkout --quiet master
# Bring in any master commits pushed from another machine first.
git merge --quiet --ff-only origin/master 2>/dev/null || true

if [ "$new_commits" -gt 0 ] && ! git merge --no-edit upstream/master; then
  conflicted="$(git diff --name-only --diff-filter=U)"
  if [ -z "$conflicted" ]; then
    # Failed before touching anything (no git identity, for example).
    git merge --abort 2>/dev/null || true
    git checkout --quiet "$start_branch"
    echo
    echo "O merge não rodou: veja a mensagem do git acima. Nada foi alterado."
    exit 1
  fi
  echo
  echo "Conflito no merge. Arquivos em conflito:"
  echo "$conflicted"
  echo
  echo "Para resolver:"
  echo "  1. Abra cada arquivo acima e escolha o que fica (procure por <<<<<<<)"
  echo "  2. git add <arquivo>"
  echo "  3. git commit --no-edit"
  echo "  4. Rode este script de novo"
  echo "Para desistir deste merge: git merge --abort && git checkout $start_branch"
  exit 1
fi

if [ "$new_commits" -gt 0 ] && ! git diff --quiet ORIG_HEAD HEAD -- package.json package-lock.json; then
  echo "Dependências mudaram: rodando npm install..."
  npm install
fi

echo "Conferindo se ainda compila..."
if ! npm run build; then
  git restore public/index.html 2>/dev/null || true
  echo
  echo "O build quebrou (nada foi enviado para o GitHub). Você está no branch master."
  echo "Se o erro fala de src/locales/pt-BR.ts, o projeto original criou textos novos:"
  echo "  1. Traduza em src/locales/pt-BR.ts as chaves que o erro aponta (\"Property '...' is missing\")"
  echo "  2. git commit -am \"i18n: traduz textos novos para pt-BR\""
  echo "  3. Rode este script de novo"
  exit 1
fi
git restore public/index.html 2>/dev/null || true

# Plain `git push` has no GitHub login on this machine; reuse the GitHub CLI's.
if command -v gh >/dev/null 2>&1; then
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' push --quiet origin master
else
  git push --quiet origin master
fi
echo "master atualizado no seu fork."

if [ -n "$start_branch" ] && [ "$start_branch" != "master" ]; then
  git checkout --quiet "$start_branch"
  echo
  echo "Você voltou para '$start_branch'. Para trazer as novidades para ele:"
  echo "  git merge master"
fi
