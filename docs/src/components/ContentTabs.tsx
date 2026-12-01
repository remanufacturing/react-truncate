'use client'

import {
  Tabs as BlackworkTabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from 'blackwork'
import React, { Children, type PropsWithChildren, isValidElement } from 'react'

type TabItemProps = PropsWithChildren<{ label: string }>

export function Tabs({ children }: PropsWithChildren) {
  const items = Children.toArray(children).filter(isValidElement<TabItemProps>)
  return (
    <BlackworkTabs defaultValue={items[0]?.props.label}>
      <TabsList aria-label={items.map((item) => item.props.label).join(' / ')}>
        {items.map((item) => (
          <TabsTrigger key={item.props.label} value={item.props.label}>
            {item.props.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </BlackworkTabs>
  )
}

export function TabItem({ label, children }: TabItemProps) {
  return <TabsContent value={label}>{children}</TabsContent>
}
