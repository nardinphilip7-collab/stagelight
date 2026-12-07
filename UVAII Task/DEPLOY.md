# Free hosting: Vercel (frontend) + PythonAnywhere (backend)

| Part | Host | URL |
|---|---|---|
| Next.js frontend | Vercel Hobby (free) | `https://<project>.vercel.app` |
| Django API + SQLite + uploads | PythonAnywhere Beginner (free) | `https://<username>.pythonanywhere.com` |

PythonAnywhere free limits: 512 MB disk (uploads count), one web app, no WebSockets,
and you must click **"Run until 3 months from today"** on the Web tab every 3 months.

## 1. Backend on PythonAnywhere

1. Sign up at <https://www.pythonanywhere.com> (Beginner account). Your username becomes the API domain.
2. Open **Consoles → Bash** and run:

   ```bash
   git clone https://github.com/nardinphilip7-collab/stagelight.git
   cd "stagelight/UVAII Task/backend"
   mkvirtualenv --python=python3.11 stagelink
   pip install -r requirements.txt
   DEBUG=False python manage.py migrate
   DEBUG=False python manage.py collectstatic --noinput
   python manage.py createsuperuser
   python -c "import secrets; print(secrets.token_urlsafe(50))"   # copy this -> SECRET_KEY
   ```

3. **Web tab → Add a new web app → Manual configuration → Python 3.11.**
4. On the Web tab set:
   - **Virtualenv:** `/home/<username>/.virtualenvs/stagelink`
   - **Static files:**
     | URL | Directory |
     |---|---|
     | `/static/` | `/home/<username>/stagelight/UVAII Task/backend/staticfiles` |
     | `/media/`  | `/home/<username>/stagelight/UVAII Task/backend/media` |
   - **Force HTTPS:** on
5. Click the **WSGI configuration file** link, replace its contents with
   [`backend/deploy/pythonanywhere_wsgi.py`](backend/deploy/pythonanywhere_wsgi.py),
   and fill in `USERNAME` and `SECRET_KEY`.
6. Click **Reload**. Check `https://<username>.pythonanywhere.com/api/opportunities/` returns JSON.

### Updating the backend later

```bash
cd ~/"stagelight/UVAII Task/backend" && git pull && workon stagelink
pip install -r requirements.txt
DEBUG=False python manage.py migrate && DEBUG=False python manage.py collectstatic --noinput
```

Then click **Reload** on the Web tab.

## 2. Frontend on Vercel

From `UVAII Task/stagelink`:

```bash
vercel login
vercel link                     # create project, accept detected Next.js settings
vercel env add NEXT_PUBLIC_API_URL production   # value: https://<username>.pythonanywhere.com/api
vercel --prod
```

Or in the Vercel dashboard: **Import** the GitHub repo, set **Root Directory** to
`UVAII Task/stagelink`, add the `NEXT_PUBLIC_API_URL` env var, and deploy. Every push
to `main` then redeploys automatically.

> `NEXT_PUBLIC_*` values are baked in at build time. Redeploy after changing it.
