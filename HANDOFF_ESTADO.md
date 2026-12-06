# Estado Consolidado — NorteMetais SimLab 4.0 (Handoff para Novo Chat)

## Arquitetura Congelada (Base: Manual Completo v2.6 Final)
- **Motor:** Three.js PBR (v0.170.0 via CDN importmap) + HTML/CSS/JS puro + GitHub Pages (`https://faguiar01.github.io/nortemetais-simlab-40/`).
- **Repositório:** `Faguiar01/nortemetais-simlab-40` (editado via `github.dev`).
- **Dados e Regras:** `cenario.json` desacoplado (`seed: B1_SEED_2027`), auto-save em `localStorage`, `.simlab` com checksum SHA-256 (pure JS em `js/sha256.js`, flag `ADULTERADO` em `C6_Etica`), apenas 2 CSVs estatísticos (Paradas B1 e SMED_Fluxo B4, UTF-8 BOM, `;`, vírgula decimal), LGPD por Squad/pseudônimo.
- **Prefixos obrigatórios:** `Avatar_`, `Portao_`, `Trigger_`, `Obs_`, `Linha_`, `Estacao_SMED_`, `Coletor_`.
- **Chaves (hash SHA-256 em `js/dataEngine.js`):** B1 `NM-B1-DIAG`, B2 `NM-B2-METRO`, B3 `NM-B3-ERGO`, B4 `NM-B4-KANBAN`, B5 `NM-B5-AUDIT`, Painel Docente (`Ctrl+Shift+P`) `SENAI2027`.

## Arquivos Atuais na Raiz do Repositório (`v0.1.7-zonas-e`)
- `index.html`, `cenario.json`, `CREDITOS_LICENCAS.md`, `README.md`, `css/style.css`
- `js/sha256.js`, `js/dataEngine.js`, `js/sceneBuilder.js`, `js/ihmManager.js`, `js/main.js`
- `assets/models/COMO_ADICIONAR_GLB.txt`

## O que já está pronto e validado
- Galpão 40m x 25m PBR (telha corrugada, grades vazadas, contraventamento em X, Linhas A/B/C com roletes e torres Andon 3 cores, 8 pontos `Obs_` detalhados com pesos exatos de 1.080s Antes -> até -580s Depois).
- Central Visual de EPIs 3D no Vestiário + marcadores luminosos `[E]` pulsantes no piso (Ciano/Âmbar/Verde) em todos os triggers e obstáculos (visíveis em 3D e Modo 2D).
- Câmera 3ª pessoa com clamp interno, Modo 2D Planta Baixa (`M`), Diagrama Espaguete luminoso + export PNG, tela de escolha para PCs compartilhados, Painel Docente `Ctrl+Shift+P`.

## Próxima Sprint
- **Sprint 2 (opcional):** Avatar humano `.GLB` (Mixamo) no campo `avatar.glbUrl` do `cenario.json`.
- **Sprint 3 (`v0.2a-metrologia`):** `Portao_Bloco2`, Bancada de Recebimento & Metrologia (OS, paquímetro virtual M6 x M8, gabarito passa/não passa, Poka-Yoke, `C2_Qualidade`).
