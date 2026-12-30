from datetime import timedelta

from django.db import migrations, models
from django.utils import timezone


def backfill_enrollment_expiry(apps, schema_editor):
    Enrollment = apps.get_model("learning", "Enrollment")
    now = timezone.now()
    for enrollment in Enrollment.objects.all().iterator():
        expires_at = enrollment.enrolled_at + timedelta(days=365)
        if enrollment.access_status == "active":
            label = "1 Year"
            if expires_at <= now:
                enrollment.access_status = "expired"
                label = "Expired"
        else:
            label = "Expired" if enrollment.access_status == "expired" else "Revoked"
        enrollment.expires_at = expires_at
        enrollment.expires_label = label
        enrollment.save(update_fields=["expires_at", "expires_label", "access_status"])


class Migration(migrations.Migration):
    dependencies = [
        ("learning", "0002_accesskey"),
    ]

    operations = [
        migrations.AddField(
            model_name="enrollment",
            name="expires_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="enrollment",
            name="expires_label",
            field=models.CharField(default="1 Year", max_length=50),
        ),
        migrations.RunPython(backfill_enrollment_expiry, migrations.RunPython.noop),
    ]
