import { useState, type FormEvent } from 'react'

import { useLocale } from '../i18n'
import { AVATARS, NAME_MAX_LENGTH } from '../lib/student/types'
import { useStudent } from '../student/context'
import { Avatar } from './Avatar'

export function ProfileForm() {
  const { locale, t } = useLocale()
  const { profile, saveProfile } = useStudent()
  const [name, setName] = useState(profile.displayName)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [saved, setSaved] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const displayName = name.trim()
    setName(displayName)
    setSaved(await saveProfile({ displayName, avatar, locale }))
  }

  return (
    <form className="panel profile-form" onSubmit={(event) => void submit(event)}>
      <Avatar profile={{ displayName: name.trim(), avatar, locale }} large />
      <div className="profile-form__fields">
        <label className="field">
          <span>{t('profile.name')}</span>
          <input
            value={name}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="nickname"
            onChange={(event) => {
              setName(event.target.value)
              setSaved(false)
            }}
            data-testid="profile-name"
          />
        </label>
        <fieldset className="swatches">
          <legend>{t('profile.color')}</legend>
          {AVATARS.map((option) => (
            <label key={option} className={`swatch avatar--${option}`}>
              <input
                type="radio"
                name="avatar"
                checked={avatar === option}
                onChange={() => {
                  setAvatar(option)
                  setSaved(false)
                }}
              />
              <span className="visually-hidden">{t(`avatar.${option}`)}</span>
            </label>
          ))}
        </fieldset>
        <div className="profile-form__save">
          <button type="submit" className="btn btn--primary" data-testid="profile-save">
            {t('profile.save')}
          </button>
          <span role="status">{saved ? t('profile.saved') : null}</span>
        </div>
      </div>
    </form>
  )
}
