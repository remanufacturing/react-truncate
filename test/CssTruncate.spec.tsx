import { render, screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'
import { CssTruncate } from '@/CssTruncate'

it('uses native CSS without measuring when no callback is provided', () => {
  const measure = vi.spyOn(HTMLElement.prototype, 'getClientRects')
  try {
    const { rerender } = render(
      <CssTruncate data-testid="css-text">Text content</CssTruncate>,
    )
    expect(screen.getByTestId('css-text')).toHaveTextContent('Text content')
    rerender(
      <CssTruncate lines={0} data-testid="css-text">
        Text content
      </CssTruncate>,
    )
    expect(screen.getByTestId('css-text')).toHaveTextContent('Text content')
    expect(measure).not.toHaveBeenCalled()
  } finally {
    measure.mockRestore()
  }
})
