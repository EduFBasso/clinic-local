from django import forms
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import Professional, DeviceSession, ProfessionalSettings


class ProfessionalCreationForm(forms.ModelForm):
    """Admin form for creating professionals with manual password."""

    password1 = forms.CharField(label="Senha", widget=forms.PasswordInput)
    password2 = forms.CharField(
        label="Confirmar senha", widget=forms.PasswordInput
    )

    class Meta:
        model = Professional
        fields = (
            "email",
            "first_name",
            "last_name",
            "display_name",
            "phone",
            "register_number",
            "specialty",
            "can_manage_professionals",
            "city",
            "state",
            "is_active",
            "is_staff",
            "is_superuser",
        )

    def clean_password2(self):
        password1 = self.cleaned_data.get("password1")
        password2 = self.cleaned_data.get("password2")
        if password1 and password2 and password1 != password2:
            raise forms.ValidationError("As senhas não conferem.")
        return password2

    def save(self, commit=True):
        user = super().save(commit=False)
        user.set_password(self.cleaned_data["password1"])
        if commit:
            user.save()
            self.save_m2m()
        return user


class ProfessionalChangeForm(forms.ModelForm):
    """Admin form for editing professionals.

    Nova senha é opcional: deixe em branco para manter a senha atual.
    Se preenchida, as duas devem coincidir e a senha é atualizada imediatamente.
    """

    new_password1 = forms.CharField(
        label="Nova senha",
        widget=forms.PasswordInput,
        required=False,
        help_text="Deixe em branco para manter a senha atual.",
    )
    new_password2 = forms.CharField(
        label="Confirmar nova senha",
        widget=forms.PasswordInput,
        required=False,
    )

    class Meta:
        model = Professional
        fields = (
            "email",
            "first_name",
            "last_name",
            "display_name",
            "phone",
            "register_number",
            "specialty",
            "can_manage_professionals",
            "city",
            "state",
            "is_active",
            "is_staff",
            "is_superuser",
            "groups",
            "user_permissions",
        )

    def clean(self):
        cleaned_data = super().clean()
        p1 = cleaned_data.get("new_password1")
        p2 = cleaned_data.get("new_password2")
        if p1 or p2:
            if p1 != p2:
                raise forms.ValidationError("As senhas não conferem.")
        return cleaned_data

    def save(self, commit=True):
        user = super().save(commit=False)
        new_password = self.cleaned_data.get("new_password1")
        if new_password:
            user.set_password(new_password)
        if commit:
            user.save()
            self.save_m2m()
        return user


@admin.register(Professional)
class ProfessionalAdmin(BaseUserAdmin):
    """Django Admin canonical management for professionals.

    - Superuser uses only Django Admin to create/manage professionals.
    - New professional creation requires manual password (password1/password2).
    """

    form = ProfessionalChangeForm
    add_form = ProfessionalCreationForm

    list_display = (
        "first_name",
        "last_name",
        "email",
        "register_number",
        "is_active",
        "is_staff",
    )
    search_fields = ("first_name", "last_name", "email", "register_number")
    list_filter = ("is_active", "is_staff")
    readonly_fields = ("last_login", "created_at")
    ordering = ("email",)

    fieldsets = (
        (None, {"fields": ("email", "new_password1", "new_password2")}),
        (
            "Identificação",
            {
                "fields": (
                    "first_name",
                    "last_name",
                    "display_name",
                    "phone",
                    "register_number",
                    "specialty",
                    "can_manage_professionals",
                )
            },
        ),
        ("Endereço", {"fields": ("city", "state")}),
        (
            "Permissões",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Datas", {"fields": ("last_login", "created_at")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "first_name",
                    "last_name",
                    "display_name",
                    "phone",
                    "register_number",
                    "specialty",
                    "can_manage_professionals",
                    "city",
                    "state",
                    "password1",
                    "password2",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                ),
            },
        ),
    )
    filter_horizontal = ("groups", "user_permissions")


@admin.register(DeviceSession)
class DeviceSessionAdmin(admin.ModelAdmin):
    list_display = ("professional", "device_id", "is_active", "created_at", "last_seen_at", "terminated_at")
    list_filter = ("is_active", "professional")
    search_fields = ("professional__email", "device_id")
    readonly_fields = ("created_at", "last_seen_at", "terminated_at")



@admin.register(ProfessionalSettings)
class ProfessionalSettingsAdmin(admin.ModelAdmin):
    list_display = (
        "professional",
        "pix_key_type",
        "pix_key_value",
        "work_start_hour",
        "work_start_minute",
        "work_end_hour",
        "work_end_minute",
        "slot_minutes",
        "default_duration_minutes",
        "default_visit_type",
        "updated_at",
    )
    search_fields = ("professional__email", "pix_key_value")
    list_filter = ("pix_key_type",)
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        ("Profissional", {"fields": ("professional",)}),
        (
            "Agenda padrão",
            {
                "fields": (
                    "work_start_hour",
                    "work_start_minute",
                    "work_end_hour",
                    "work_end_minute",
                    "slot_minutes",
                    "default_duration_minutes",
                    "default_visit_type",
                )
            },
        ),
        (
            "Mensageria",
            {"fields": ("confirm_message_enabled", "confirm_message_template")},
        ),
        (
            "PIX",
            {"fields": ("pix_key_type", "pix_key_value")},
        ),
        ("Datas", {"fields": ("created_at", "updated_at")}),
    )



