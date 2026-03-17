import * as React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import Button from '../../ui/Button';

export default function AudienceBuilder() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Define the Audience</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-4">
          {/* Rule Builder UI will go here */}
          <p className="text-sm text-gray-500">
            Customer tags <span className="font-semibold">is</span> VIP
          </p>
          <Button variant="secondary" className="w-fit">
            + Add Rule
          </Button>
          <p className="mt-2 text-sm">
            Matches ~<span className="font-semibold">1,245</span> customers
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
