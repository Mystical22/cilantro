import { useEffect, useState } from 'react'
import { findRecipe, latestPhoto, type Book, type Meal } from './core/book'
import { drawingOf, drawingOfDish } from './core/pictures'
import type { Subject } from './paint/dish'
import { painting } from './paint/paint'
import { usePhoto } from './photos'
import { useStore } from './store'

/** The painted drawings. They're made in web/art. */
const files = import.meta.glob<string>('./art/*.webp', { eager: true, import: 'default', query: '?url' })
export const drawings = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.slice(6, -5), url]))

export function Drawing({ name, className = '' }: { name: string; className?: string }) {
  return <img className={`drawing ${className}`} src={drawings[name]} alt="" loading="lazy" draggable={false} />
}

export const IngredientDrawing = ({ of }: { of: string }) => <Drawing name={drawingOf(of)} />

export const pictureOf = (book: Book, meal: Pick<Meal, 'photo' | 'recipeId'>) =>
  meal.photo ?? (meal.recipeId ? latestPhoto(book, meal.recipeId) : null)

/** The samples come with a drawing. Every other recipe gets its own painting. */
export const dishImage = (dish: Subject): Promise<string> =>
  (dish.id.startsWith('sample-') ? Promise.reject() : painting(dish)).catch(() => drawings[drawingOfDish(dish.title)])

function Painting({ dish, alt }: { dish: Subject; alt: string }) {
  const [image, setImage] = useState(dish.id.startsWith('sample-') ? drawings[drawingOfDish(dish.title)] : undefined)
  const key = JSON.stringify(dish)
  useEffect(() => {
    let isCurrent = true
    dishImage(dish).then((url) => isCurrent && setImage(url))
    return () => { isCurrent = false }
  }, [key])
  return image ? <img className="drawing" src={image} alt={alt} draggable={false} /> : <span className="drawing" />
}

/** The user's own photo of a dish if there is one, or a painting. */
export function DishPicture({ title, recipeId, photo = null, alt = '' }: { title: string; recipeId: string | null; photo?: string | null; alt?: string }) {
  const { book } = useStore()
  const id = pictureOf(book, { photo, recipeId })
  const image = usePhoto(id)
  if (id && image !== '') return image ? <img className="drawing" src={image} alt={alt} draggable={false} /> : <span className="drawing" />
  const recipe = findRecipe(book, recipeId)
  const dish = recipe ? { id: recipe.id, look: recipe.look, title: recipe.title, ingredients: recipe.ingredients, vibes: recipe.vibes } : { id: title, look: 0, title, ingredients: [], vibes: [] }
  return <Painting key={dish.id} dish={dish} alt={alt} />
}
