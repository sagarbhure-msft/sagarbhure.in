# DNS setup: GoDaddy → Azure Static Web Apps

How to point `sagarbhure.in` (apex) and `www.sagarbhure.in` at the Azure Static Web App, with the apex as the default domain.

Source: Microsoft Learn, [Set up an apex domain in Azure Static Web Apps](https://learn.microsoft.com/azure/static-web-apps/apex-domain-external) ("Set up with an A record"), [Set up a custom domain](https://learn.microsoft.com/azure/static-web-apps/custom-domain-external), and [Manage the default domain](https://learn.microsoft.com/azure/static-web-apps/custom-domain-default).

## Placeholders

Fill these in from the Azure portal before touching DNS.

| Placeholder | Where to find it | Example shape |
| --- | --- | --- |
| `<DEFAULT_HOSTNAME>` | Static Web App → **Overview** → **URL** (drop `https://`) | `gentle-river-0a1b2c3d4.5.azurestaticapps.net` |
| `<STABLE_INBOUND_IP>` | Static Web App → **Overview** → **JSON View** → `stableInboundIP` | `20.x.x.x` |
| `<TXT_TOKEN>` | Static Web App → **Custom domains** → **+ Add** → `sagarbhure.in` → record type **TXT** → **Generate code** | long random string |

## Target records

| Type | Name (GoDaddy "Name") | Value | TTL | Purpose |
| --- | --- | --- | --- | --- |
| `TXT` | `@` | `<TXT_TOKEN>` | 600 s (custom) or 1/2 hour | Proves ownership of the apex to Azure |
| `A` | `@` | `<STABLE_INBOUND_IP>` | 600 s during setup, 1 hour after | Apex traffic → Static Web Apps |
| `CNAME` | `www` | `<DEFAULT_HOSTNAME>` | 600 s during setup, 1 hour after | `www` → Static Web Apps (globally distributed) |

Leave `MX`, email-related `TXT` (SPF, DKIM, DMARC), `NS` and `SOA` records alone.

Note from Microsoft: an `A` record sends apex traffic to a single regional host, so the apex does not get global distribution. `www` (CNAME) does. GoDaddy has no `ALIAS`/`ANAME`/CNAME flattening at the apex, so this is the only in-place option. Moving the zone to Azure DNS (alias record) removes the limitation if it ever matters.

## Before you start

1. Note the current records so you can roll back. In GoDaddy, **DNS** → **DNS Records**; take a screenshot, or use **Export zone file** if your account shows it.
2. Lower TTLs first. Set the existing `@` A record and `www` CNAME TTL to 600 seconds (GoDaddy's minimum custom TTL) and wait for the *old* TTL to expire (often 1 hour) before switching. This makes both the switch and any rollback fast.
3. If any `CAA` records exist for `sagarbhure.in`, they must allow the certificate authority Azure uses for free managed certificates (historically DigiCert, `digicert.com`; confirm against current Azure guidance), or the TLS certificate cannot be issued. If there are no `CAA` records (the usual case on GoDaddy), nothing to do.

## Step 1: Validate the apex with TXT

1. Azure portal → Static Web App → **Settings** → **Custom domains** → **+ Add** → **Custom domain on other DNS**.
2. Domain name: `sagarbhure.in` → **Next**. Hostname record type: **TXT** → **Generate code**. Copy the value. This is `<TXT_TOKEN>`. Select **Close** (validation continues in the background).
3. GoDaddy: sign in → **My Products** → next to `sagarbhure.in` select **DNS** (or **Domain** → **Manage DNS**).
4. **Add New Record**: Type `TXT`, Name `@`, Value `<TXT_TOKEN>`, TTL `Custom: 600 seconds` (or 1/2 hour). **Save**.
5. Back in Azure, the domain status moves from *Validating* to *Ready* once the TXT record is visible. This can take from a few minutes to a few hours; Microsoft notes apex changes can take up to 72 hours.

Keep the TXT record after validation. It does no harm and is useful if Azure ever re-validates.

## Step 2: Point the apex with an A record

1. GoDaddy **DNS Records**: find any existing `A` record with Name `@`. A new GoDaddy domain usually has one with value **Parked** (or a GoDaddy IP) that serves the parking page. **Edit** it (or delete it and add a new one) so there is exactly **one** `A @` record:
   - Type `A`, Name `@`, Value `<STABLE_INBOUND_IP>`, TTL `Custom: 600 seconds`.
2. Delete any other `A @` records and any `AAAA @` records. Multiple apex records would send some visitors elsewhere.
3. Check **Forwarding** (same DNS page, *Forwarding* section, or **Domain** → **Forwarding**). If domain forwarding is set for `sagarbhure.in`, **delete it**. GoDaddy forwarding replaces your `A @` record with its own forwarding servers.
4. If the domain is connected to a GoDaddy product (Websites + Marketing, Airo site, parked page), disconnect it, or GoDaddy may recreate its records.

## Step 3: Point www with a CNAME

1. GoDaddy usually has `CNAME www → @`. **Edit** it: Type `CNAME`, Name `www`, Value `<DEFAULT_HOSTNAME>`, TTL `Custom: 600 seconds`. **Save**.
2. Azure portal → **Custom domains** → **+ Add** → **Custom domain on other DNS** → `www.sagarbhure.in` → record type **CNAME** → **Add**. Azure validates using the CNAME you just created.

The Free plan allows 2 custom domains per app; these two use both.

## Step 4: Make the apex the default domain

When both domains show **Ready** with a certificate:

1. Azure portal → **Custom domains** → select `sagarbhure.in` → **Set default**.
2. Refresh the table and confirm `sagarbhure.in` is marked *default*.

From then on, requests to `www.sagarbhure.in` and to `<DEFAULT_HOSTNAME>` redirect to `https://sagarbhure.in/`.

## Step 5: Raise TTLs

After everything is verified for a day, raise the `A @` and `CNAME www` TTLs to **1 hour**. Fewer lookups, still quick to change later.

## Verification

From PowerShell:

```powershell
nslookup -type=TXT sagarbhure.in 8.8.8.8      # shows <TXT_TOKEN>
nslookup -type=A sagarbhure.in 8.8.8.8        # only <STABLE_INBOUND_IP>
nslookup www.sagarbhure.in 8.8.8.8            # CNAME to <DEFAULT_HOSTNAME>
Resolve-DnsName sagarbhure.in -Type A -Server 1.1.1.1

curl.exe -sI https://sagarbhure.in/                  # 200, strict-transport-security, content-security-policy
curl.exe -sI https://www.sagarbhure.in/              # 301/308 → https://sagarbhure.in/
curl.exe -sI http://sagarbhure.in/                   # redirect to https://
curl.exe -sI https://<DEFAULT_HOSTNAME>/             # redirect to https://sagarbhure.in/
curl.exe -sI https://sagarbhure.in/about             # 301 → /about/
curl.exe -sI https://sagarbhure.in/blog              # 301 → /writing/
curl.exe -sI https://sagarbhure.in/does-not-exist/   # 404 (custom 404 page)
```

From bash, the same with `dig +short TXT sagarbhure.in`, `dig +short sagarbhure.in`, `dig +short www.sagarbhure.in CNAME` and `curl -sI`.

Also check the certificate in a browser (padlock → certificate: issued for `sagarbhure.in`), and that <https://dnschecker.org> shows the new `A` record in most regions.

## Rollback

1. In GoDaddy, restore the previous `A @` and `CNAME www` values from your screenshot or zone export (with TTL at 600 s this takes effect within about 10 minutes for most resolvers).
2. In Azure, **Unset default** on `sagarbhure.in` if the apex should stop redirecting other hostnames. Optionally delete the custom domains from the app.
3. The site stays available at `https://<DEFAULT_HOSTNAME>/` throughout; DNS changes never affect it.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| Azure stuck on *Validating* | TXT not visible yet, typo in value, or TXT added to Name `www` instead of `@`. Check with `nslookup -type=TXT`. |
| Apex still shows GoDaddy parking page | Old *Parked* `A @` record still present, or domain forwarding still on. |
| `www` works, apex times out | `A @` value wrong, or an extra `A`/`AAAA` record at `@`. |
| Certificate error on apex | Certificate still being issued after validation (wait), or a `CAA` record blocks it. |
| Mixed results between networks | Old TTL still cached. Wait for the previous TTL to expire. |
