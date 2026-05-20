import { z } from 'zod';

export const transactionSchema = z.object({
  type: z.enum(['income', 'expense'], {
    required_error: 'Выберите тип операции',
  }),
  amount: z
    .number({
      required_error: 'Введите сумму',
      invalid_type_error: 'Сумма должна быть числом',
    })
    .positive('Сумма должна быть больше нуля')
    .finite('Введите корректную сумму')
    .max(999_999_999, 'Сумма слишком большая'),
  categoryId: z.string().min(1, 'Выберите категорию'),
  date: z.string().min(1, 'Укажите дату').regex(/^\d{4}-\d{2}-\d{2}$/, 'Некорректный формат даты'),
  comment: z.string().max(200, 'Комментарий не более 200 символов').optional(),
  budgetScope: z.enum(['personal', 'family']),
  isRecurring: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z
    .string()
    .min(1, 'Введите название категории')
    .max(50, 'Название не более 50 символов'),
  type: z.enum(['income', 'expense'], {
    required_error: 'Выберите тип категории',
  }),
  color: z.string().min(1, 'Выберите цвет'),
  icon: z.string().min(1, 'Выберите иконку'),
  budgetScope: z.enum(['personal', 'family', 'both']),
  limit: z
    .union([z.number().positive('Лимит должен быть больше нуля').max(999_999_999, 'Лимит слишком большой'), z.nan()])
    .optional()
    .transform((val) => (typeof val === 'number' && !isNaN(val) ? val : undefined)),
  isQuickAccess: z.boolean().optional(),
});

export const goalSchema = z
  .object({
    name: z.string().min(1, 'Введите название цели').max(100, 'Название не более 100 символов'),
    targetAmount: z
      .number({
        required_error: 'Введите целевую сумму',
        invalid_type_error: 'Сумма должна быть числом',
      })
      .positive('Целевая сумма должна быть больше нуля')
      .max(999_999_999, 'Сумма слишком большая'),
    currentAmount: z
      .number({
        invalid_type_error: 'Сумма должна быть числом',
      })
      .min(0, 'Накопленная сумма не может быть отрицательной')
      .max(999_999_999, 'Сумма слишком большая'),
    deadline: z.string().min(1, 'Укажите дату цели'),
    budgetScope: z.enum(['personal', 'family']),
    color: z.string().min(1, 'Выберите цвет'),
  })
  .refine((data) => data.currentAmount <= data.targetAmount, {
    message: 'Накопленная сумма не может превышать целевую',
    path: ['currentAmount'],
  });

export type TransactionFormData = z.infer<typeof transactionSchema>;
export type CategoryFormData = z.infer<typeof categorySchema>;
export type GoalFormData = z.infer<typeof goalSchema>;
