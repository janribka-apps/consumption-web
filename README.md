# consumption-web

## Lokální vývoj

Verze Node.js je jen v [`.nvmrc`](.nvmrc) (major verze, teď `26`). Podle ní se řídí CI
(`setup-node`) i build image (build arg `NODE_VERSION`). Výchozí `ARG NODE_VERSION` v
[`docker/Dockerfile`](docker/Dockerfile) a `engines.node` v [`src/package.json`](src/package.json)
a [`.github/release/package.json`](.github/release/package.json) s ní musí souhlasit; když se
rozejdou, CI selže (krok „Node version matches .nvmrc“).

- Správnou verzi přepne `nvm use` nebo `fnm use` v kořeni repa (nebo v `src/`).
- pnpm v `src/` s jinou major verzí Node skončí chybou `ERR_PNPM_UNSUPPORTED_ENGINE`
  (`engineStrict` v `src/pnpm-workspace.yaml`), `npm` v `.github/release` chybou `EBADENGINE`
  (`engine-strict` v `.github/release/.npmrc`).
- Node 25+ už nemá corepack. Verzi pnpm určuje `packageManager` v `src/package.json`; nainstaluj
  ji přes `npm install -g corepack && corepack enable`.
- Příkazy (lint, testy, build, e2e) jsou v [CLAUDE.md](CLAUDE.md).

Nová verze Node: změň `.nvmrc`, `ARG NODE_VERSION` v `docker/Dockerfile` a oba `engines.node`.

## Vydávání verzí

Verze vydává automaticky [semantic-release](https://semantic-release.gitbook.io/)
(konfigurace [`.releaserc.json`](.releaserc.json)) při každém merge do `main` — žádný
ruční tag, žádný `CHANGELOG.md`. Changelog jsou
[GitHub Releases](https://github.com/janribka-apps/consumption-web/releases).

| Typ v názvu PR                                              | Nová verze                       |
| ----------------------------------------------------------- | -------------------------------- |
| `feat`                                                      | minor (0.1.0 → 0.2.0)            |
| `fix`, `perf`, `refactor`, `build`, `revert`, `chore(deps)` | patch (0.1.0 → 0.1.1)            |
| `!` před dvojtečkou (např. `feat!: ...`)                    | major (0.1.0 → 1.0.0)            |
| `docs`, `test`, `ci`, ostatní `chore`                       | žádná — bez image a bez nasazení |

Postup v CI (`ci.yml`, job `Release & Push Image`): dry run semantic-release zjistí další
verzi → build image → Trivy scan → push
`ghcr.io/janribka-apps/consumption-web:vX.Y.Z-<sha7>` → teprve potom tag `vX.Y.Z`
a GitHub Release → nasazení do dev. Když build nebo scan selže, verze nevznikne.

Runtime image `nginx:1.30-alpine` je v `docker/Dockerfile` připnutý digestem. Dependabot jednou měsíčně
otevře PR `chore(deps): bump nginx ...` s novým digestem (přestavěný image s opravami). Když CI projde,
mergni ho: vznikne patch verze a nasadí se do dev. Přechod na novou stabilní větev nginx (1.32) je ruční PR.
Build stage `node` se do image nedostane a jeho verzi určuje `.nvmrc`.

Verze semantic-release a jeho pluginů (včetně všech závislostí) jsou připnuté v
[`.github/release/package-lock.json`](.github/release/package-lock.json); CI je instaluje
přes `npm ci`. Aktualizace: v `.github/release` spusť
`npm install --ignore-scripts <balíček>@<verze>` a commitni `package.json` i lockfile.

## Nasazování

Image se staví jednou a stejný image jde do všech prostředí. Konfigurace prostředí
(`API_BASE_URL`, `ENABLE_DEVTOOLS`) se čte až za běhu z `/config.js`, který kontejner
vygeneruje při startu z ConfigMapy `web-env` v gitops overlayi
([`docker/prod/40-runtime-config.sh`](docker/prod/40-runtime-config.sh)).

- **Dev:** automaticky po každé nové verzi (CI volá workflow `deploy.yml`).
- **Ručně a rollback:** Actions → **Deploy** → Run workflow → prostředí a verze (např.
  `v0.1.1`). Starší verze = rollback. Z terminálu:
  `gh workflow run deploy.yml -f environment=dev -f version=v0.1.1`.
- Workflow ověří, že verze i její image existují, a zapíše tag image do
  `apps/web/overlays/<prostředí>/kustomization.yaml` v `consumption-gitops`; ArgoCD ho
  do pár minut nasadí. Každé nasazení je vidět v GitHubu v záložce **Deployments**
  (GitHub Environments). Záznam znamená "zapsáno do gitops", ne "běží" — GitHub na
  ArgoCD nedosáhne, stav ověříš v ArgoCD.
- **Prod:** po nasazení na dev čeká v CI běhu každé nové verze krok **Deploy to prod** na
  schválení v GitHub Environment `prod` (běh → **Review deployments** → `prod` → **Approve and
  deploy**; jen z `main`). Čeká jen nejnovější verze: starší běh, který ještě čeká, nová verze
  zruší (krok **Cancel older prod approvals**). Verzi starší, než je v
  `apps/web/overlays/prod/kustomization.yaml` v `consumption-gitops`, krok odmítne (běh skončí
  chybou).
- **Rollback prod:** jen ručně, Actions → **Deploy** → prostředí `prod` a starší verze (nebo
  `gh workflow run deploy.yml -f environment=prod -f version=v0.1.13`), se stejným schválením.
  Nasadí se, až bude prod server běžet.
