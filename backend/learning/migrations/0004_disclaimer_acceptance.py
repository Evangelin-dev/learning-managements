from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("learning", "0003_enrollment_expiry"),
    ]

    operations = [
        migrations.AddField(
            model_name="enrollment",
            name="disclaimer_accepted",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="enrollment",
            name="disclaimer_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="enrollment",
            name="disclaimer_version",
            field=models.CharField(blank=True, default="", max_length=20),
        ),
        migrations.AddField(
            model_name="paymentorder",
            name="disclaimer_accepted",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="paymentorder",
            name="disclaimer_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="paymentorder",
            name="disclaimer_version",
            field=models.CharField(blank=True, default="", max_length=20),
        ),
        migrations.AddField(
            model_name="accesskey",
            name="disclaimer_accepted",
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name="accesskey",
            name="disclaimer_accepted_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="accesskey",
            name="disclaimer_version",
            field=models.CharField(blank=True, default="", max_length=20),
        ),
    ]
