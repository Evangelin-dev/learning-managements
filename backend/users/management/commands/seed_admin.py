import os

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()


class Command(BaseCommand):
    help = "Create or ensure the default admin user exists from env or CLI options."

    def add_arguments(self, parser):
        parser.add_argument(
            "--email",
            default=os.getenv("ADMIN_EMAIL", "admin@vilaiyosai.edu"),
            help="Admin email address",
        )
        parser.add_argument(
            "--password",
            default=os.getenv("ADMIN_PASSWORD", "Admin@12345"),
            help="Admin password",
        )
        parser.add_argument(
            "--name",
            default=os.getenv("ADMIN_NAME", "Vilaiyosai Admin"),
            help="Admin full name",
        )

    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        password = options["password"]
        full_name = options["name"].strip()

        existing = User.objects.filter(email__iexact=email).first()
        if existing:
            self.stdout.write(
                self.style.WARNING(f"Admin user already exists: {existing.email}")
            )
            return

        user = User.objects.create_superuser(
            email=email,
            password=password,
            full_name=full_name,
        )
        self.stdout.write(
            self.style.SUCCESS(f"Created admin user: {user.email} (role={user.role})")
        )
