import { latestPhoto, type Book, type Meal } from './core/book'
import { drawingOf, drawingOfDish } from './core/pictures'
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

/** The user's own photo of a dish if there is one, or a drawing. */
export function DishPicture({ title, recipeId, photo = null, alt = '' }: { title: string; recipeId: string | null; photo?: string | null; alt?: string }) {
  const { book } = useStore()
  const id = pictureOf(book, { photo, recipeId })
  const image = usePhoto(id)
  if (id && !image) return <span className="drawing" />
  return image ? <img className="drawing" src={image} alt={alt} draggable={false} /> : <Drawing name={drawingOfDish(title)} />
}
