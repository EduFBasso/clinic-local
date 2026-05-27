from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('register', '0044_add_ui_theme_to_professional'),
    ]

    operations = [
        migrations.RemoveField(
            model_name='professional',
            name='totp_secret',
        ),
        migrations.DeleteModel(
            name='WebAuthnCredential',
        ),
    ]
