# Save flowers for everybody

The same way Common Ground saves notes: a Google Sheet and a small script. Free, about 5 minutes. Use a new Sheet, not the Common Ground one.

## 1. Make the Sheet

1. Make a new Google Sheet. Name it **Spring Garden flowers**.
2. Open **Extensions → Apps Script**.
3. Delete what is there. Paste everything from [`server/Code.gs`](server/Code.gs). Save.
4. At the top choose the function **setup** and click **Run**. Allow the permissions.

A tab called **flowers** appears in the Sheet.

## 2. Put the script online

1. Click **Deploy → New deployment**. Type: **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**.
3. Click **Deploy** and copy the **Web app URL**. It ends with `/exec`.

## 3. Connect the website

Open [`config.js`](config.js), paste the URL between the quotes, and commit:

    const SERVER_URL='https://script.google.com/macros/s/.../exec';

## 4. Turn on the website

In this repo: **Settings → Pages → Branch: main → Save**. After a minute the garden is at
https://aiyazhumagaliyeva.github.io/aiyas-spring-garden/

## Remove a flower

In the Sheet, change **status** from `show` to `hide`.

## Good to know

- Anyone with the link can add a name, and everybody can see all names.
- Bad words are checked on the website, not in the Sheet. A blocked word that reaches the Sheet another way is still not shown.
- If you change `Code.gs`: **Deploy → Manage deployments → Edit → New version**.
