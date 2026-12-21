import { useState } from 'react'
import { X } from 'lucide-react'
import './MultiSelect.css'

const DEFAULT_OPTIONS = [
  'Food included',
  'Room service',
  'Breakfast included',
  'Kitchen available',
]

function MultiSelect({
  hint,
  id,
  label,
  onChange,
  options = DEFAULT_OPTIONS,
  value = [],
}) {
  const [inputValue, setInputValue] = useState('')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const normalizedInput = inputValue.trim().toLowerCase()
  const availableOptions = options.filter((option) =>
    option.toLowerCase().includes(normalizedInput)
    && !value.some((selected) => selected.toLowerCase() === option.toLowerCase()),
  )
  const canCreateOption = normalizedInput.length > 0
    && !options.some((option) => option.toLowerCase() === normalizedInput)
    && !value.some((selected) => selected.toLowerCase() === normalizedInput)
  const optionsId = `${id}-options`

  function addOption(candidate) {
    const enteredOption = candidate.trim()
    const option = options.find(
      (availableOption) => availableOption.toLowerCase() === enteredOption.toLowerCase(),
    ) || enteredOption

    if (!option || value.some((selected) => selected.toLowerCase() === option.toLowerCase())) {
      return
    }

    onChange([...value, option])
    setInputValue('')
    setIsMenuOpen(true)
  }

  function removeOption(optionToRemove) {
    onChange(value.filter((option) => option !== optionToRemove))
  }

  return (
    <div className="multi-select-field">
      <label htmlFor={id}>{label}</label>
      <div
        className="multi-select"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsMenuOpen(false)
          }
        }}
      >
        <div className="multi-select-control">
          {value.map((option) => (
            <span className="multi-select-chip" key={option}>
              {option}
              <button
                aria-label={`Remove ${option}`}
                onClick={() => removeOption(option)}
                type="button"
              >
                <X aria-hidden="true" size={12} />
              </button>
            </span>
          ))}
          <input
            aria-autocomplete="list"
            aria-controls={optionsId}
            aria-expanded={isMenuOpen}
            autoComplete="off"
            className="multi-select-input"
            id={id}
            onChange={(event) => {
              setInputValue(event.target.value)
              setIsMenuOpen(true)
            }}
            onFocus={() => setIsMenuOpen(true)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                if (inputValue.trim()) {
                  addOption(inputValue)
                }
              } else if (event.key === 'Escape') {
                setIsMenuOpen(false)
              }
            }}
            placeholder={value.length ? 'Add another option…' : 'Choose or type an option…'}
            value={inputValue}
          />
        </div>
        {isMenuOpen && (
          <div
            aria-label={`${label} options`}
            className="multi-select-menu"
            id={optionsId}
          >
            {availableOptions.map((option) => (
              <button
                className="multi-select-option"
                key={option}
                onClick={() => addOption(option)}
                type="button"
              >
                {option}
              </button>
            ))}
            {canCreateOption && (
              <button
                className="multi-select-option multi-select-create-option"
                onClick={() => addOption(inputValue)}
                type="button"
              >
                Create “{inputValue.trim()}”
              </button>
            )}
            {availableOptions.length === 0 && !canCreateOption && (
              <p className="multi-select-empty">No more matching options.</p>
            )}
          </div>
        )}
      </div>
      {hint && <span className="multi-select-hint">{hint}</span>}
    </div>
  )
}

export default MultiSelect
