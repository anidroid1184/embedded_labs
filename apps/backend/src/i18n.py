from typing import Annotated, Any, Literal

from fastapi import Depends, Query

Locale = Literal["es", "en"]
LOCALES = {"es", "en"}


def normalize_locale(raw: str | None) -> Locale:
    return "es" if raw and raw.lower().startswith("es") else "en"


def localize(value: Any, language: Locale) -> Any:
    """Replaces every {"es": ..., "en": ...} inside value with one language."""
    if isinstance(value, dict):
        if value and value.keys() <= LOCALES:
            return value.get(language) or next(iter(value.values()))
        return {key: localize(item, language) for key, item in value.items()}
    if isinstance(value, list):
        return [localize(item, language) for item in value]
    return value


def requested_language(
    locale: Annotated[str | None, Query(description="es or en. Defaults to en.")] = None,
) -> Locale:
    return normalize_locale(locale)


Language = Annotated[Locale, Depends(requested_language)]
