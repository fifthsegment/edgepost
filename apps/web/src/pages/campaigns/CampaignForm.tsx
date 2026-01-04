import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Eye } from 'lucide-react';
import { toast } from 'sonner';
import type { Campaign, CreateCampaignRequest } from '@edgepost/shared';

export function CampaignForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditing = !!id;

  const [formData, setFormData] = useState<CreateCampaignRequest>({
    title: '',
    subject: '',
    contentHtml: '',
    contentText: '',
    listIds: [],
  });

  const { data: campaign, isLoading: isLoadingCampaign } = useQuery({
    queryKey: ['campaigns', id],
    queryFn: () => api.get<Campaign>(`/campaigns/${id}`),
    enabled: isEditing,
  });

  useEffect(() => {
    if (campaign) {
      setFormData({
        title: campaign.title,
        subject: campaign.subject,
        contentHtml: campaign.contentHtml ?? '',
        contentText: campaign.contentText ?? '',
        listIds: campaign.listIds ?? [],
      });
    }
  }, [campaign]);

  const createMutation = useMutation({
    mutationFn: (data: CreateCampaignRequest) =>
      api.post<Campaign>('/campaigns', data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign created');
      navigate(`/campaigns/${data.id}`);
    },
    onError: () => toast.error('Failed to create campaign'),
  });

  const updateMutation = useMutation({
    mutationFn: (data: CreateCampaignRequest) =>
      api.put<Campaign>(`/campaigns/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      toast.success('Campaign updated');
      navigate(`/campaigns/${id}`);
    },
    onError: () => toast.error('Failed to update campaign'),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      updateMutation.mutate(formData);
    } else {
      createMutation.mutate(formData);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  if (isEditing && isLoadingCampaign) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate('/campaigns')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold tracking-tight">
          {isEditing ? 'Edit Campaign' : 'New Campaign'}
        </h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Campaign Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    placeholder="Internal campaign name"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject Line</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({ ...formData, subject: e.target.value })
                    }
                    placeholder="Enter your email subject"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Content</CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="html">
                  <TabsList>
                    <TabsTrigger value="html">HTML</TabsTrigger>
                    <TabsTrigger value="text">Plain Text</TabsTrigger>
                    <TabsTrigger value="preview">Preview</TabsTrigger>
                  </TabsList>
                  <TabsContent value="html" className="mt-4">
                    <Textarea
                      value={formData.contentHtml}
                      onChange={(e) =>
                        setFormData({ ...formData, contentHtml: e.target.value })
                      }
                      placeholder="<p>Your HTML content here...</p>"
                      className="min-h-[400px] font-mono text-sm"
                    />
                  </TabsContent>
                  <TabsContent value="text" className="mt-4">
                    <Textarea
                      value={formData.contentText}
                      onChange={(e) =>
                        setFormData({ ...formData, contentText: e.target.value })
                      }
                      placeholder="Your plain text content here..."
                      className="min-h-[400px]"
                    />
                  </TabsContent>
                  <TabsContent value="preview" className="mt-4">
                    <div className="border rounded-lg p-4 min-h-[400px] bg-white">
                      <div
                        className="prose max-w-none"
                        dangerouslySetInnerHTML={{
                          __html: formData.contentHtml || '<p>No content yet</p>',
                        }}
                      />
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  <Save className="mr-2 h-4 w-4" />
                  {isSubmitting ? 'Saving...' : 'Save Draft'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() =>
                    window.open(
                      `data:text/html,${encodeURIComponent(formData.contentHtml)}`,
                      '_blank'
                    )
                  }
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Preview in New Tab
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}
