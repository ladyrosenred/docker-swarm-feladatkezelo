<!-- [AI1] Anthropic, Claude Code, Claude Opus 5.5 – a fájl generálása saját
     specifikáció alapján, saját ellenőrzéssel és teszteléssel, 2026.12.07–08. -->
# Feladatkezelő – Docker Swarm projektfeladat

Háromszolgáltatásos kanban-feladatkezelő webalkalmazás, amely egy háromnode-os **Docker Swarm**-fürtön fut az **Azure**-ban, nyilvános HTTPS-címmel.

Felhőszámítás / Cloud Computing – gyakorlati projektfeladat.

## Nyilvános URL

**https://feladatkezelo-772a58.denmarkeast.cloudapp.azure.com**

A `http://` cím automatikusan HTTPS-re irányít. Költségkímélés miatt a virtuális gépek a bemutatón kívül leállítva lehetnek (lásd: [Költségkímélés](#költségkímélés)).

## Az alkalmazás célja

Kanban-tábla három oszloppal: **Teendő**, **Folyamatban**, **Kész**.

- új feladat felvétele (a Teendő oszlopba kerül);
- feladat mozgatása az oszlopok között (áthúzással vagy a nyilas gombokkal);
- feladat törlése;
- oszloponkénti darabszám.

A lábléc minden kérés után kiírja, melyik **web-replika** és melyik **API-replika** szolgálta ki a kérést, így a Swarm terheléselosztása és a skálázás a felületen is látszik. Az adatok PostgreSQL-adatbázisban, tartós volume-on tárolódnak.

## Architektúra

```mermaid
flowchart LR
  user([Böngésző]) -->|HTTPS 443 / HTTP 80| ingress[Swarm ingress<br/>swarm-manager nyilvános IP]
  ingress --> proxy[proxy<br/>Caddy, Let's Encrypt TLS]
  subgraph frontend [overlay: frontend]
    proxy
    web1[web replika 1<br/>nginx]
    web2[web replika 2<br/>nginx]
    api1[api replika 1<br/>Node.js]
    api2[api replika 2<br/>Node.js]
  end
  subgraph backend [overlay: backend]
    db[(db<br/>PostgreSQL 16.4<br/>volume: db-data)]
  end
  proxy -->|web:80| web1 & web2
  web1 & web2 -->|/api → api:3000| api1 & api2
  api1 & api2 -->|db:5432| db
```

### Szolgáltatások

| Service | Szerep | Image | Replika | Hálózat |
|---|---|---|---|---|
| `web` | Felhasználói felület (HTML/JS), a `/api` kéréseket név alapján továbbítja az `api` felé | `brigitfaery/feladatkezelo-web:1.0.0` (saját, nginx 1.27 alapon) | 2 | frontend |
| `api` | REST API, üzleti logika, validáció | `brigitfaery/feladatkezelo-api:1.0.0` (saját, Node.js 22) | 2 | frontend, backend |
| `db` | Tartós adattárolás | `postgres:16.4-alpine` | 1 (managerhez kötve) | backend |
| `proxy` | Egyetlen nyilvános belépési pont, HTTPS (segédszolgáltatás) | `caddy:2.8.4-alpine` | 1 (managerhez kötve) | frontend |

- A szolgáltatások **név alapján** érik el egymást (`web:80`, `api:3000`, `db:5432`) a Swarm beépített DNS-én keresztül.
- **Két overlay hálózat:** a `web` nem látja az adatbázist, csak az `api` csatlakozik mindkét hálózathoz.
- **Csak a `proxy` publikál portot** (80, 443). A `web`, az `api` és a `db` kívülről nem érhető el.
- Minden service-en van **healthcheck** és **restart_policy** (`condition: any`). A `web` és az `api` frissítése gördülő (rolling update, `start-first`, hiba esetén `rollback`).
- Az adatbázis jelszava **Docker secret** (`db_password`), a repóban nincs jelszó.

### API-végpontok

| Metódus | Útvonal | Leírás |
|---|---|---|
| `GET` | `/api/tasks` | feladatok listája (legújabb elöl) |
| `POST` | `/api/tasks` | `{ "title": "..." }` – új feladat (1–200 karakter) |
| `PATCH` | `/api/tasks/:id` | `{ "status": "todo" \| "doing" \| "done" }` – oszlopváltás |
| `DELETE` | `/api/tasks/:id` | törlés |
| `GET` | `/api/info` | a kiszolgáló replika hostneve és a verzió |
| `GET` | `/health` | 200, ha az adatbázis elérhető, különben 503 |

### Infrastruktúra (Azure)

| Elem | Érték |
|---|---|
| Előfizetés | Azure for Students |
| Régió | `denmarkeast` (a `germanywestcentral`-ban a telepítéskor nem volt szabad B1s-kapacitás) |
| VM-ek | 3 × `Standard_B1s` (1 vCPU, 1 GB RAM), Ubuntu 24.04, Docker Engine 29 |
| Swarm | `swarm-manager` (10.10.1.4, Leader), `swarm-worker1` (10.10.1.5), `swarm-worker2` (10.10.1.6) |
| Nyilvános IP | csak a managernek (statikus, Azure DNS-név) |
| Tűzfal (NSG) | 80 és 443 bárhonnan; 22 (SSH) csak kulccsal – a bemutató idejére bárhonnan elérhető, egyébként egyetlen IP-címre korlátozva; a Swarm-portok csak a VNet-en belül |

## Repó szerkezete

```
api/                 Node.js API (src/, test/, Dockerfile)
web/                 kanban-felület és nginx-konfiguráció (public/, nginx.conf, Dockerfile)
proxy/Caddyfile      a HTTPS-proxy konfigurációja (Swarm config)
stack.yml            Swarm stack: proxy, web, api, db
.github/workflows/   GitHub Actions: teszt → build → push a Docker Hubra
infra/azure/         Azure-infrastruktúra szkriptek és cloud-init
scripts/             Swarm, telepítő, helyi próba és tesztszkriptek
.env.example         minta a helyi beállításokhoz (a .env nem kerül a repóba)
```

## Előfeltételek

- Azure for Students előfizetés és **Azure CLI** (`az login`)
- **Git Bash** (Windows) vagy bármilyen bash
- **Node.js 22** (egységtesztekhez)
- **Docker Desktop** (helyi próbához)
- **GitHub-fiók** és **Docker Hub-fiók** (personal access token a GitHub Actionshöz)

Helyi beállítások:

```bash
cp .env.example .env        # majd töltsd ki: DOCKERHUB_USER, FQDN, GIT_REPO_URL
```

## Build: GitHub Actions → Docker Hub

Az image-eket a [`.github/workflows/docker-publish.yml`](.github/workflows/docker-publish.yml) workflow készíti. Egy `v*.*.*` git-címke feltöltésekor:

1. lefutnak az API egységtesztjei (`npm test`);
2. ha átmentek, a `web` és az `api` image elkészül (`linux/amd64`);
3. az image-ek a Docker Hubra kerülnek a verziószámmal megegyező taggel (`v1.0.0` → `1.0.0`). `latest` tag nem készül.

Szükséges beállítások a GitHub-repóban (Settings → Secrets and variables → Actions):
- **Variables:** `DOCKERHUB_USERNAME`
- **Secrets:** `DOCKERHUB_TOKEN` (Docker Hub personal access token, Read & Write)

Új verzió kiadása:

```bash
git tag -a v1.0.1 -m "1.0.1"
git push origin v1.0.1
```

A Swarm-node-ok nem buildelnek, csak letöltik a kész image-et (a `docker stack deploy` nem építi meg a Dockerfile-t).

## Telepítés lépései

### 1. Helyi próba (laptop, Docker Desktop)

```bash
cd api && npm ci && npm test && cd ..   # 17 egységteszt
./scripts/local-test.sh                 # egynode-os Swarm, http://localhost:8080
docker stack rm projekt && docker swarm leave --force
```

### 2. Azure-infrastruktúra

```bash
bash infra/azure/create-infra.sh
# a végén kiírja a manager FQDN-jét – írd be a .env FQDN sorába
```

### 3. Swarm-fürt (1 manager + 2 worker)

```bash
bash scripts/swarm-init.sh
```

A szkript a manageren `docker swarm init --advertise-addr 10.10.1.4` parancsot futtat, majd a két workert csatlakoztatja (`docker swarm join`), végül kiírja a `docker node ls` kimenetét.

### 4. Stack-telepítés

```bash
. scripts/lib-ssh.sh       # mgr = parancs futtatása a manageren
mgr "git clone $GIT_REPO_URL ~/app"
mgr "cd ~/app && ./scripts/create-secret.sh"     # db_password secret, véletlen jelszóval
mgr "cd ~/app && DOCKERHUB_USER=$DOCKERHUB_USER SITE_ADDRESS=$FQDN ./scripts/deploy.sh"
```

Ellenőrzés:

```bash
mgr "docker node ls; docker stack services projekt; docker stack ps projekt"
curl https://$FQDN/api/info
```

## Tesztelés

| # | Teszt | Parancs / lépés |
|---|---|---|
| – | Egységtesztek (17 db) | `cd api && npm test` (a GitHub Actions is futtatja) |
| T1 | Funkcionális: rögzítés és visszaolvasás | böngészőben feladat felvétele, áthelyezése, oldalfrissítés |
| T2 | Skálázás 2 → 3 | `mgr 'cd ~/app && ./scripts/tests/t2-scale.sh'` |
| T3 | Hibatűrés: konténer leállítása | `mgr 'cd ~/app && ./scripts/tests/t3-failover.sh'` |
| T3b | Hibatűrés: worker node kiesése | `bash scripts/tests/t3b-node-failure.sh` (laptopról) |
| T4 | Perzisztencia | `mgr "cd ~/app && DOCKERHUB_USER=… SITE_ADDRESS=… ./scripts/tests/t4-persistence.sh"` |
| T5 | Külső elérés mobilinternetről | a nyilvános URL megnyitása telefonon |

Eredmények röviden:
- **T1:** a nyilvános HTTPS-címen felvett feladat a Folyamatban oszlopba áthelyezve az oldal frissítése után is ott maradt.
- **T2:** az `api` 3/3 replikára nőtt, mindhárom node-on fut egy, és a kéréseket három különböző replika szolgálta ki.
- **T3:** a `docker rm -f`-fel leállított konténert a Swarm kb. 12 másodpercen belül pótolta (`Failed … exit (137)` → új `Running` task).
- **T3b:** a `swarm-worker1` leállításakor (`Down`) a rajta futó taskok átkerültek a `swarm-worker2`-re, az alkalmazás közben is válaszolt.
- **T4:** a felvett adat megmaradt a `db` konténer újralétrehozása (`docker service update --force`) és a teljes stack eltávolítása és újratelepítése után is, mert a `projekt_db-data` volume megmaradt.


## Biztonság

- Az adatbázis jelszava **Docker secret**, véletlenszerűen generált, senki nem ismeri, és a repóba nem kerül.
- A Docker Hub-token csak a GitHub titkai között van, a naplókban rejtve.
- A repóban nincs jelszó, token, SSH-kulcs vagy `.env` fájl (`.gitignore`).
- Kívülről csak a 80-as és a 443-as port érhető el (a `proxy`), valamint az SSH csak kulccsal (jelszavas belépés tiltva); az SSH a bemutató idejére bárhonnan elérhető, egyébként egyetlen IP-címre korlátozva.
- A workereknek nincs nyilvános IP-jük; a manageren keresztül érhetők el.
- Az `api` konténer nem rootként fut.
- A Swarm-csatlakozási tokent a fürt létrehozása után lecseréltük.

## Ismert korlátozások

- A `db` egyetlen példány a manageren, helyi volume-mal: a manager kiesése az adatbázis kiesését jelenti (nincs adatbázis-replikáció).
- Egyetlen manager van, ezért a Swarm vezérlősíkja (Raft) nem redundáns. A node-szintű hibatűrés a workerekre vonatkozik.
- A `proxy` is a manageren fut (a tanúsítvány-volume miatt), így a nyilvános elérés is a managertől függ.
- A Swarm a visszatért node-ra magától nem rendezi vissza a futó taskokat; kiegyensúlyozáshoz `docker service update --force`.
- Az 1 GB RAM-os node-okon az erőforráskorlátok szűkek, nagy terhelésre a rendszer nincs méretezve.
- Felhasználókezelés és bejelentkezés nincs: a tábla közös.

## Opcionális: Cloudflare Quick Tunnel

A HTTPS-t a Caddy adja, ezért tunnel nem szükséges. Ha mégis kellene egy ideiglenes, alternatív cím, a manageren:

```bash
curl -fsSL -o cloudflared.deb https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64.deb
sudo dpkg -i cloudflared.deb
cloudflared tunnel --url http://localhost:80
```

A kiírt `https://….trycloudflare.com` cím ideiglenes. Használat után a tunnelt le kell állítani (Ctrl+C).

## Opcionális: build Docker Build Cloudon

A GitHub Actions helyett a laptopról is lehet felhőben buildelni a Docker Pro csomag build-perceiből:

```bash
docker buildx create --driver cloud <dockerhub-név>/<builder-név>
docker buildx build --builder cloud-<dockerhub-név>-<builder-név> --platform linux/amd64 \
  --push -t <dockerhub-név>/feladatkezelo-api:1.0.0 api
```

## Költségkímélés

```bash
bash infra/azure/stop-vms.sh      # leállítás és felszabadítás (nincs számítási díj)
bash infra/azure/start-vms.sh     # indítás a bemutató előtt (~10 perccel)
bash infra/azure/destroy-infra.sh # minden törlése az értékelés után (megerősítést kér)
```

A statikus IP-cím és a DNS-név leállítás után is megmarad, így az URL nem változik.
