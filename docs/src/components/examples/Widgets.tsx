import { Slider, Switch } from 'blackwork'
import React, { useId } from 'react'
import { type Languages, type TranslationKey, getTranslation } from '@/i18n'
import { cn } from '@/utils'
import {
  ChineseRichText,
  ChineseStringText,
  RichText,
  ShorterChineseStringText,
  ShorterStringText,
  StringText,
} from './Data'

export const DEFAULT_WIDTH_VALUE = 100
export const DEFAULT_LINES_VALUE = 3
export const DEFAULT_HTML_VALUE = true
export const DEFAULT_CUSTOM_VALUE = false
export const DEFAULT_END_VALUE = 5

const ExampleContainer = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      {...props}
      className={cn(
        'not-prose border-border bg-muted my-6 box-border w-full rounded-md border p-3 text-base leading-6 [&_a]:underline',
        className,
      )}
    />
  )
})

ExampleContainer.displayName = 'ExampleContainer'

interface ExampleFormLabelProps {
  lang: Languages
  labelKey: TranslationKey
}

function ExampleFormItem({
  lang,
  labelKey,
  labelId,
  children,
}: React.PropsWithChildren<ExampleFormLabelProps & { labelId: string }>) {
  return (
    <div
      className="not-prose my-6 grid items-center gap-x-3 text-base leading-6"
      style={{
        gridTemplateColumns: `${lang === 'zh' ? '6rem' : '8.5rem'} minmax(0, 8rem) 4ch`,
      }}
    >
      <span id={labelId}>{getTranslation(lang, labelKey)}</span>
      {children}
    </div>
  )
}

type SharedItemProps = ExampleFormLabelProps & { 'data-testid'?: string }

interface FormRangeProps extends SharedItemProps {
  min: number
  max: number
  value: number
  onChange: (v: number) => void
  percentable?: boolean
}

const FormRange: React.FC<FormRangeProps> = ({
  lang,
  labelKey,
  value,
  onChange,
  percentable = true,
  min,
  max,
  ...rests
}) => {
  const labelId = useId()

  return (
    <ExampleFormItem lang={lang} labelKey={labelKey} labelId={labelId}>
      <Slider
        aria-labelledby={labelId}
        thumbAlignment="edge"
        min={min}
        max={max}
        value={value}
        onValueChange={(next) => {
          if (typeof next === 'number') onChange(next)
        }}
        {...rests}
      />

      <span className="whitespace-nowrap tabular-nums">
        {value}
        {percentable ? '%' : ''}
      </span>
    </ExampleFormItem>
  )
}

interface FormSwitchProps extends Omit<SharedItemProps, 'value'> {
  checked: boolean
  onChange: (v: boolean) => void
}

const FormSwitch: React.FC<FormSwitchProps> = ({
  lang,
  labelKey,
  checked,
  onChange,
  ...rests
}) => {
  const labelId = useId()

  return (
    <ExampleFormItem lang={lang} labelKey={labelKey} labelId={labelId}>
      <Switch
        className="relative h-5 w-9 after:absolute after:-inset-y-1 after:inset-x-0 [&>[data-slot=switch-thumb][data-checked]]:translate-x-4 [&>[data-slot=switch-thumb]]:size-4"
        aria-labelledby={labelId}
        checked={checked}
        onCheckedChange={onChange}
        {...rests}
      />
    </ExampleFormItem>
  )
}

const CurrentContent: React.FC<{
  isZh: boolean
  html?: boolean
  shorter?: boolean
}> = ({ isZh, html = false, shorter = false }) => {
  if (isZh) {
    if (shorter) return <ShorterChineseStringText />
    return html ? <ChineseRichText /> : <ChineseStringText />
  }

  if (shorter) return <ShorterStringText />
  return html ? <RichText /> : <StringText />
}

// Abbreviation of `ExampleWidgets`
export class EW {
  // Layout
  static Container = ExampleContainer

  // Content
  static Content = CurrentContent

  // Form
  static Range = FormRange
  static Switch = FormSwitch
}
