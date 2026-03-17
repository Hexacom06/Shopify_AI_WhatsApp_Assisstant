import * as React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '../../ui/Card';

export default function CostEstimator() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cost Estimator</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm">
          Estimated Cost: <span className="font-semibold">₹870</span> for ~1,245 recipients
        </p>
      </CardContent>
    </Card>
  );
}
