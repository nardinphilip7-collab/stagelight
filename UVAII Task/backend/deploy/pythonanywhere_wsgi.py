# PythonAnywhere WSGI file for the StageLink backend.
#
# Paste this into the WSGI file linked on your PythonAnywhere "Web" tab
# (/var/www/<username>_pythonanywhere_com_wsgi.py), replacing its contents,
# then fill in the two placeholders below. Do NOT commit the real secret key.
import os
import sys

USERNAME = 'YOUR_USERNAME'  # <- your PythonAnywhere username
PROJECT_DIR = f'/home/{USERNAME}/stagelight/UVAII Task/backend'

if PROJECT_DIR not in sys.path:
    sys.path.insert(0, PROJECT_DIR)

os.environ['DJANGO_SETTINGS_MODULE'] = 'config.settings'
os.environ['DEBUG'] = 'False'
# Generate one in a PythonAnywhere Bash console with:
#   python -c "import secrets; print(secrets.token_urlsafe(50))"
os.environ['SECRET_KEY'] = 'PASTE_A_LONG_RANDOM_SECRET_HERE'

from django.core.wsgi import get_wsgi_application  # noqa: E402

application = get_wsgi_application()
