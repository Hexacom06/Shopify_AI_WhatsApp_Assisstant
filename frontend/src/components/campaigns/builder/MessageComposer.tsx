import * as React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { Label } from '../../ui/Label';
import { Select } from '../../ui/Select';
import { Input } from '../../ui/Input';

export default function MessageComposer() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Compose the Message</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <Label htmlFor="template">WhatsApp Template</Label>
          <Select id="template">
            <option value="promo_1">Diwali Blast (Approved)</option>
            <option value="promo_2">New Arrivals (Approved)</option>
            <option value="promo_3">Abandoned Cart (Pending)</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="var1">Discount Code {'{{discount_code}}'}</Label>
          <Input id="var1" placeholder="e.g., DIWALI20" />
        </div>
      </CardContent>
    </Card>
  );
}
