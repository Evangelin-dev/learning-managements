from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("users", "0002_emailotp"),
    ]

    operations = [
        migrations.AddField(
            model_name="emailotp",
            name="purpose",
            field=models.CharField(
                choices=[
                    ("signup", "Signup"),
                    ("login", "Login"),
                    ("password_reset", "Password reset"),
                ],
                default="signup",
                max_length=20,
            ),
        ),
    ]
