# F1Lab VPS operations

Canonical copies of production deploy scripts, systemd unit, and nginx site config. This tree lives on the **`server`** branch only.

## Layout

| Path | Installed on VPS |
|------|------------------|
| `ops/deploy/deploy-f1lab.sh` | `/usr/local/bin/deploy-f1lab` |
| `ops/deploy/deploy-f1lab-ssh-wrapper.sh` | `/usr/local/bin/deploy-f1lab-ssh-wrapper` |
| `ops/systemd/f1lab.service` | `/etc/systemd/system/f1lab.service` |
| `ops/nginx/f1lab-ir.conf` | `/etc/nginx/sites-available/f1lab-ir` |

Application code is deployed from **`main`** into `/home/ubuntu/apps/F1Lab`. Each deploy resets that clone to `origin/main`.

## Release workflow

1. Merge or push changes on **`main`** (application).
2. Merge `main` into **`server`** and push `server`.
3. GitHub Actions on `server` runs quality checks and SSH deploy.

## One-time / manual install on VPS

```bash
cd /home/ubuntu/apps/F1Lab
git fetch origin server
git checkout server -- ops   # or clone and run from server branch
sudo ./ops/install-to-vps.sh
```

## GitHub Actions deploy key

The `ubuntu` user `authorized_keys` entry should force:

```
command="/usr/local/bin/deploy-f1lab-ssh-wrapper",restrict ssh-ed25519 … github-actions-f1lab
```

Secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`.

## Security notes

- **Ops scripts are not self-updating.** `deploy-f1lab` only warns when the installed scripts differ from `origin/server`. Review the diff, then run `sudo ./ops/install-to-vps.sh` by hand.
- **systemd sandbox.** `f1lab.service` runs with `ProtectSystem=strict` and may only write `.next/cache`. After installing a new unit, check `systemctl status f1lab`, `journalctl -u f1lab` and `systemd-analyze security f1lab`. If something needs another writable path, add a `ReadWritePaths=` line rather than removing the sandbox.
- **Dedicated user (recommended).** The service still runs as `ubuntu`, which has sudo. Moving it to an unprivileged `f1lab` user without sudo, and limiting the deploy user's sudoers entry to `systemctl {start,stop,restart,status} f1lab`, `journalctl -u f1lab` and `fuser -k 3000/tcp`, means a compromise of the Node process is not root on the VPS.
- **nginx.** The site config adds `limit_req` on `/api/`, TLS 1.2/1.3 only and `server_tokens off`. The `map` and `limit_req_zone` blocks must sit in the `http {}` context. Enabling Cloudflare Authenticated Origin Pulls (commented in the config) keeps the origin reachable only through Cloudflare.
- **Application headers.** CSP, HSTS, `X-Frame-Options` and the other security headers are set by Next (`next.config.ts`), so nginx does not repeat them.
