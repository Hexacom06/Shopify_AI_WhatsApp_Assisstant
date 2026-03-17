import * as React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';
import { RadioGroup, RadioGroupItem } from '../../ui/RadioGroup';
import { Label } from '../../ui/Label';
import { Input } from '../../ui/Input';

export default function Scheduler() {
  const [scheduled, setScheduled] = React.useState('now');
  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule & Launch</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <RadioGroup>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="now" id="now" onClick={() => setScheduled('now')} />
            <Label htmlFor="now">Send Now</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="later" id="later" onClick={() => setScheduled('later')} />
            <Label htmlFor="later">Schedule for Later</Label>
          </div>
        </RadioGroup>
        {scheduled === 'later' && (
           <div className="grid grid-cols-2 gap-4">
            <Input type="date" />
            <Input type="time" />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
