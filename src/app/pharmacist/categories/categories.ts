import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CategoriesService } from '../services/categories';

@Component({
  selector: 'app-categories',
  imports: [FormsModule],
  templateUrl: './categories.html',
  styleUrl: './categories.scss',
})
export class Categories implements OnInit {

  categories: any[] = [];
  categoryName = '';
  editingId: number | null = null;
  message = '';

  constructor(private categoriesService: CategoriesService) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (data) => {
        this.categories = data.results ?? data;
      },
      error: (error) => console.error(error)
    });
  }

  saveCategory(): void {
    const data = { name: this.categoryName.trim() };

    if (!data.name) return;

    const request = this.editingId !== null
      ? this.categoriesService.updateCategory(this.editingId, data)
      : this.categoriesService.addCategory(data);

    request.subscribe({
      next: () => {
        this.message = this.editingId !== null
          ? 'Category updated successfully!'
          : 'Category added successfully!';

        this.resetForm();
        this.loadCategories();
      },
      error: (error) => {
        console.error(error);
        this.message = 'Unable to save category. Check whether the name already exists.';
      }
    });
  }

  editCategory(category: any): void {
    this.editingId = category.id;
    this.categoryName = category.name;
  }

  deleteCategory(id: number): void {
    if (!confirm('Are you sure you want to delete this category?')) return;

    this.categoriesService.deleteCategory(id).subscribe({
      next: () => {
        this.message = 'Category deleted successfully!';
        this.loadCategories();
      },
      error: (error) => {
        console.error(error);
        this.message = 'Could not delete category. It may be linked to medicines.';
      }
    });
  }

  resetForm(): void {
    this.categoryName = '';
    this.editingId = null;
  }
}