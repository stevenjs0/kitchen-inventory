import { notFound } from 'next/navigation';
import { getCategoryById } from '@/lib/actions/categories.actions';
import { getAllRooms } from '@/lib/actions/rooms.actions';
import { CategoryForm } from '@/features/categories/infrastructure/ui/category-form';

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [category, rooms] = await Promise.all([
    getCategoryById(id),
    getAllRooms(),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <div className="container mx-auto p-4 space-y-6 pb-24 md:pb-8 max-w-xl">
      <main className="bg-card/50 backdrop-blur-sm rounded-xl border p-6 shadow-sm">
        <CategoryForm rooms={rooms} category={category} />
      </main>
    </div>
  );
}
