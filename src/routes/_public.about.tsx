import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_public/about')({
  component: About,
})

export function About() {
  return (
    <>
      <h2>About</h2>
      <p>This public page demonstrates a pathless public layout.</p>
    </>
  )
}
