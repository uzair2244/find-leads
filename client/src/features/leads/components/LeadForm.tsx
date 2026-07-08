import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lead } from '../../../types';
import { Input } from '../../../shared/ui/Input';
import { Button } from '../../../shared/ui/Button';

const leadSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.string().optional(),
  address: z.string().optional(),
  phone: z.string().optional(),
  website: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  notes: z.string().optional(),
  status: z.enum(['new', 'contacted', 'converted', 'rejected']).optional(),
  tags: z.string().optional(),
});

type LeadFormData = z.infer<typeof leadSchema>;

interface LeadFormProps {
  lead?: Lead | null;
  onSubmit: (data: LeadFormData) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export const LeadForm = ({ lead, onSubmit, onCancel, isLoading }: LeadFormProps) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: lead?.name || '',
      category: lead?.category || '',
      address: lead?.address || '',
      phone: lead?.phone || '',
      website: lead?.website || '',
      email: lead?.email || '',
      notes: lead?.notes || '',
      status: lead?.status || 'new',
      tags: lead?.tags?.join(', ') || '',
    },
  });

  useEffect(() => {
    if (lead) {
      reset({
        name: lead.name,
        category: lead.category,
        address: lead.address,
        phone: lead.phone,
        website: lead.website,
        email: lead.email,
        notes: lead.notes,
        status: lead.status,
        tags: lead.tags?.join(', ') || '',
      });
    }
  }, [lead, reset]);

  const handleFormSubmit = (data: LeadFormData) => {
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
      <Input
        label="Business Name"
        placeholder="Enter business name"
        error={errors.name?.message}
        {...register('name')}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Category"
          placeholder="e.g., Restaurant"
          {...register('category')}
        />
        <div className="space-y-1.5">
          <label className="label">Status</label>
          <select className="input" {...register('status')}>
            <option value="new">New</option>
            <option value="contacted">Contacted</option>
            <option value="converted">Converted</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <Input
        label="Address"
        placeholder="Enter address"
        {...register('address')}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Phone"
          placeholder="+1 234 567 890"
          {...register('phone')}
        />
        <Input
          label="Email"
          type="email"
          placeholder="contact@business.com"
          error={errors.email?.message}
          {...register('email')}
        />
      </div>

      <Input
        label="Website"
        placeholder="https://example.com"
        {...register('website')}
      />

      <div className="space-y-1.5">
        <label className="label">Notes</label>
        <textarea
          className="input min-h-[80px] resize-y"
          placeholder="Add any notes about this lead..."
          {...register('notes')}
        />
      </div>

      <Input
        label="Tags"
        placeholder="comma-separated tags"
        {...register('tags')}
      />

      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button type="submit" isLoading={isLoading} className="flex-1">
          {lead ? 'Update Lead' : 'Save Lead'}
        </Button>
      </div>
    </form>
  );
};
