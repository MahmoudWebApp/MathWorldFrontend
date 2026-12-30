import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQuery, createFormDataQuery } from './baseQuery';


// ============================================
// DTOs
// ============================================

export interface CreateCategoryRequest {
  NameAr: string;
  NameEn: string;
  DescriptionAr?: string;
  DescriptionEn?: string;
  Order?: number;
  StageId: number;
  TrackId?: number;
  TrackRevision?: number;
  Icon?: File;
}

export interface UpdateCategoryRequest {
  NameAr?: string;
  NameEn?: string;
  DescriptionAr?: string;
  DescriptionEn?: string;
  Order?: number;
  StageId?: number;
  Icon?: File;
}

export interface CategoryDto {
  Id: number;
  NameAr: string;
  NameEn: string;
  NameNl?: string | null;
  DescriptionNl?: string | null;
  DescriptionAr?: string;
  DescriptionEn?: string;
  Name?: string;
  Icon: string;
  StageId: number;
  Order: number;
  // Returned by updated backend; older API versions omit this field.
  ProblemsCount?: number | null;
}

export interface StageCategoryAccessDto {
  StageId: number;
  FreeCategoryIds: number[];
  FreeCategoryCount: number;
  HasSavedFreeSelection?: boolean;
  Categories: Array<{
    Id: number;
    NameAr: string;
    NameEn: string;
    NameNl?: string | null;
    DescriptionAr?: string;
    DescriptionEn?: string;
    DescriptionNl?: string | null;
    Icon: string;
    Order: number;
    ProblemsCount?: number | null;
    IsFree: boolean;
  }>;
}

export interface StudentSubscriptionDto {
  SubscriptionType: 'Free' | 'Premium';
  IsPremium: boolean;
  PremiumExpiresAtUtc?: string | null;
  FreeCategoriesPerStage: number;
  DailyNewProblemsLimit?: number | null;
}

// ============================================
// API Definition
// ============================================

export const categoriesApi = createApi({
  reducerPath: 'categoriesApi',
  baseQuery,
  tagTypes: ['Category', 'StageAccess', 'Subscription'],
  endpoints: (builder) => ({

    // Public: Get all categories - returns translated names based on Accept-Language
    getCategories: builder.query<CategoryDto[], string>({
      // Catalog metadata is public; admin edits invalidate its Category tag.
      keepUnusedDataFor: 180,
      query: () => '/categories',
      providesTags: ['Category'],
    }),

    getStageCategoryAccess: builder.query<StageCategoryAccessDto, number>({
      query: (stageId) => `/stages/${stageId}/free-categories`,
      providesTags: (_result, _error, stageId) => [
        { type: 'StageAccess', id: stageId },
      ],
    }),
    getStudentSubscription: builder.query<StudentSubscriptionDto, void>({
      query: () => '/users/subscription',
      providesTags: ['Subscription'],
    }),
    updateStageFreeCategories: builder.mutation<
      { StageId: number; FreeCategoryIds: number[] },
      { stageId: number; categoryIds: [number, number] }
    >({
      query: ({ stageId, categoryIds }) => ({
        url: `/admin/stages/${stageId}/free-categories`,
        method: 'PUT',
        body: { CategoryIds: categoryIds },
      }),
      invalidatesTags: (_result, _error, { stageId }) => [
        'Category',
        { type: 'StageAccess', id: stageId },
      ],
    }),

    // Admin: Get all categories (bilingual)
    getAdminCategories: builder.query<CategoryDto[], void>({
      query: () => '/admin/categories',
      providesTags: ['Category'],
    }),

    // Admin: Create category with optional icon upload
    createCategory: builder.mutation<CategoryDto, CreateCategoryRequest>({
      queryFn: async (data, _queryApi, _extraOptions, fetchWithBQ) => {
        const formData = new FormData();
        formData.append('NameAr', data.NameAr);
        formData.append('NameEn', data.NameEn);
        formData.append('DescriptionAr', data.DescriptionAr ?? '');
        formData.append('DescriptionEn', data.DescriptionEn ?? '');
        if (data.Order !== undefined) {
          formData.append('Order', data.Order.toString());
        }
        formData.append('StageId', data.StageId.toString());
        if (data.TrackId !== undefined) formData.append('TrackId', String(data.TrackId));
        if (data.TrackRevision !== undefined) formData.append('TrackRevision', String(data.TrackRevision));
        if (data.Icon) {
          formData.append('Icon', data.Icon);
        }

        const result = await fetchWithBQ(
          createFormDataQuery('/admin/categories', 'POST', formData)
        );

        if (result.error) return { error: result.error };
        return { data: result.data as CategoryDto };
      },
      invalidatesTags: ['Category', 'StageAccess'],
    }),

    // Admin: Update category with optional icon upload
    updateCategory: builder.mutation<CategoryDto, { Id: number; Data: UpdateCategoryRequest }>({
      queryFn: async ({ Id, Data }, _queryApi, _extraOptions, fetchWithBQ) => {
        const formData = new FormData();
        if (Data.NameAr) formData.append('NameAr', Data.NameAr);
        if (Data.NameEn) formData.append('NameEn', Data.NameEn);
        if (Data.DescriptionAr !== undefined) formData.append('DescriptionAr', Data.DescriptionAr);
        if (Data.DescriptionEn !== undefined) formData.append('DescriptionEn', Data.DescriptionEn);
        if (Data.Order !== undefined) formData.append('Order', Data.Order.toString());
        if (Data.StageId !== undefined) formData.append('StageId', Data.StageId.toString());
        if (Data.Icon) {
          formData.append('Icon', Data.Icon);
        }

        const result = await fetchWithBQ(
          createFormDataQuery(`/admin/categories/${Id}`, 'PUT', formData)
        );

        if (result.error) return { error: result.error };
        return { data: result.data as CategoryDto };
      },
      invalidatesTags: (_result, _error, { Id }) => [
        { type: 'Category', id: Id }, 'Category', 'StageAccess',
      ],
    }),

    // Admin: Delete category
    deleteCategory: builder.mutation<void, number>({
      query: (Id) => ({
        url: `/admin/categories/${Id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Category', 'StageAccess'],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetStageCategoryAccessQuery,
  useUpdateStageFreeCategoriesMutation,
  useGetStudentSubscriptionQuery,
  useGetAdminCategoriesQuery,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation,
} = categoriesApi;