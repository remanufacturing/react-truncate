import { render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { Truncate } from '@/Truncate'
import { wordBoundary } from '@/Truncate/shared/word-boundary'
import { mockWindowApis } from './config/test-config'

mockWindowApis()
it('keeps complete words and non-breaking phrases', () => {
  expect(wordBoundary('hello wonderful world', 10)).toBe(5)
  expect(wordBoundary('hello world', 5)).toBe(5)
  expect(wordBoundary('hello world', 11)).toBe(11)
  expect(wordBoundary('hello\u00a0world again', 8)).toBe(0)
})
it('preserves the default and offers word truncation', async () => {
  const { rerender } = render(
    <div>
      <Truncate lines={1}>hello wonderful world</Truncate>
    </div>,
  )
  const visible = () =>
    screen.getByTestId('truncate-root').firstElementChild!.textContent
  await waitFor(() => expect(visible()).toBe('hello wonderful…'))
  rerender(
    <div>
      <Truncate lines={1} truncateAt="word">
        hello wonderful world
      </Truncate>
    </div>,
  )
  await waitFor(() => expect(visible()).toBe('hello wonderful…'))
  rerender(
    <div>
      <Truncate lines={1} width={66} truncateAt="word">
        hello wonderful world
      </Truncate>
    </div>,
  )
  await waitFor(() => expect(visible()).toBe('hello…'))
})
it('does not split an oversized first word', async () => {
  render(
    <div>
      <Truncate lines={1} truncateAt="word">
        supercalifragilisticexpialidocious
      </Truncate>
    </div>,
  )
  await waitFor(() =>
    expect(
      screen.getByTestId('truncate-root').firstElementChild!.textContent,
    ).toBe('…'),
  )
})
