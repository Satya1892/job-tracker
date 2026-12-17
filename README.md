# Kirti's job hunt tracker

A small website for tracking job calls: company, HR contact, status, interview date / time / round, follow-ups and a comment history. It runs on GitHub Pages and saves everything to a Google Sheet you own, so it works from any phone or computer, and the data is always available as a spreadsheet (download it as Excel from the site or from Google Sheets).

## One-time setup (about 5 minutes)

### 1. Create the Google Sheet backend
1. Go to <https://sheets.new> (signed in to the Google account that should own the data) and name the sheet, e.g. **Job tracker data**.
2. In the sheet: **Extensions → Apps Script**.
3. Delete what's in the editor, paste the whole of [`apps-script/Code.gs`](apps-script/Code.gs).
4. On the line `const PIN = 'CHANGE-ME';` put your own PIN, e.g. `const PIN = '4821';`. Click **Save**.
5. Click **Deploy → New deployment**. Click the gear next to "Select type" → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
6. Click **Deploy**, then **Authorize access** and allow it with your Google account. (Google may warn that the app isn't verified: click **Advanced → Go to … (unsafe)** — it's your own script.)
7. Copy the **Web app URL** (it ends with `/exec`).

### 2. Connect the website
Either:
- open `config.js` in this repository, paste the URL between the quotes, and commit — then everyone only needs the PIN; **or**
- leave `config.js` empty: the site asks for the URL and PIN the first time on each device.

### 3. Open the site
`https://<your-github-username>.github.io/job-tracker/` — enter the PIN once per device.

## Good to know
- **Privacy:** this repository is public, so anyone can see the site's code (not your data). Your data stays in your Google Sheet; the PIN stops others reading or changing it. Use a PIN that isn't easy to guess. "Lock this device" at the bottom of the page forgets the PIN on a shared computer.
- **Changing the PIN:** edit it in Apps Script, then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. Same for any later change to `Code.gs`. The URL stays the same.
- **Editing in the sheet directly** is fine: rows you type into the *Companies* sheet appear on the site (they get an ID automatically). Keep the header row as it is.
- **Excel:** *Export to Excel* downloads every company plus a History sheet. *Import from Excel* adds new rows and updates existing ones (matched by Record ID or company name); it never deletes.
- The site refreshes every 30 seconds, so two people see each other's changes without reloading.
