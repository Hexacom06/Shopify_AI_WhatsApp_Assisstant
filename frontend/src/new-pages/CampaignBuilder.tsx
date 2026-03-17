import * as React from 'react';
import PageHeader from '../components/shared/PageHeader';
import { useParams, useNavigate } from 'react-router-dom';
import AudienceBuilder from '../components/campaigns/builder/AudienceBuilder';
import MessageComposer from '../components/campaigns/builder/MessageComposer';
import PhonePreview from '../components/PhonePreview';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Scheduler from '../components/campaigns/builder/Scheduler';
import CostEstimator from '../components/campaigns/builder/CostEstimator';
import BuilderActions from '../components/campaigns/builder/BuilderActions';

export default function CampaignBuilder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === undefined;

  // TODO: Fetch existing campaign if `id` exists

  function handleSave() {
    console.log('save campaign');
    // TODO: Save and redirect
    navigate('/new/campaigns');
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-4 md:p-6">
      <PageHeader
        title={isNew ? 'Create Campaign' : 'Edit Campaign'}
        onBack={() => navigate('/new/campaigns')}
      />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Column */}
        <div className="col-span-1 flex flex-col gap-6 lg:col-span-2">
          <AudienceBuilder />
          <MessageComposer />
          <Scheduler />
        </div>

        {/* Sidebar */}
        <div className="col-span-1 flex flex-col gap-6">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle>Live Preview</CardTitle>
            </CardHeader>
            <CardContent>
              <PhonePreview
                imageSrc="https://dummyimage.com/600x400/0e0e0e/ffffff&text=DYNAMIC%0APRODUCT%0AIMAGE"
                message={`Hi John, We noticed you left something behind!\nIf you need any assistance, feel free to reach out to us on WhatsApp at ++1111111111.\nTo opt-out, Please reply "Stop"`}
                buttons={[
                  { text: 'Complete Your Order', type: 'URL' },
                  { text: 'Stop', type: 'QUICK_REPLY' },
                ]}
              />
            </CardContent>
          </Card>
          <CostEstimator />
        </div>
      </div>
      <BuilderActions onSave={handleSave} />
    </div>
  );
}
