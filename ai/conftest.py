import os

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
os.environ.setdefault("ALLOWED_HOSTS", "localhost,127.0.0.1,ai,testserver")

import django

django.setup()
