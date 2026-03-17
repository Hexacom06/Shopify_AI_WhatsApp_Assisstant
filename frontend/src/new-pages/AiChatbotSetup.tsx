import React, { useState, useMemo } from 'react';
import { Page, Layout, Frame, Button, Toast } from '@shopify/polaris';
import { useChatbot } from '../hooks/useChatbot';
import { ChatbotBasicForm } from '../components/chatbot/ChatbotBasicForm';
import { ChatbotKnowledgeForm } from '../components/chatbot/ChatbotKnowledgeForm';
import { ChatbotAiForm } from '../components/chatbot/ChatbotAiForm';
import PhonePreview from '../components/PhonePreview';

export default function AIChatbotSetup() {
  const { config, setConfig, save, loading } = useChatbot();
  const [tab, setTab] = useState<'welcome'|'faq'|'fallback'>('welcome');
  const [toast, setToast] = useState<string|null>(null);

  const handleChange = (field: keyof typeof config, value: any) => {
    setConfig(prev => ({ ...prev, [field]: value }));
  };

  async function handleSave() {
    await save(config);
    setToast('Chatbot settings saved');
  }

  const previewMessage = useMemo(() => {
    switch(tab) {
      case 'welcome':
        return (config.welcome || '').replace('{{customer_first_name}}', 'John');
      case 'faq':
        return (config.faqs?.[0]?.a) || 'FAQ answer here…';
      case 'fallback':
        return config.fallback || "";
      default:
        return "";
    }
  }, [tab, config]);

  return (
    <Frame>
      <Page
        title="AI Chatbot Setup"
        primaryAction={{ content: 'Publish Bot', onAction: handleSave, loading }}
        secondaryActions={[{ content:'Save Draft', onAction: () => setToast('Draft saved') }]}
      >
        <Layout>
          <Layout.Section variant="oneHalf">
            <ChatbotBasicForm config={config} onChange={handleChange} />
            <ChatbotKnowledgeForm config={config} onChange={handleChange} />
            <ChatbotAiForm config={config} onChange={handleChange} />
            <div style={{marginTop:16}}>
              <Button onClick={handleSave} loading={loading}>Save</Button>
            </div>
          </Layout.Section>

          <Layout.Section variant="oneThird">
            <PhonePreview message={previewMessage} />
            <div style={{display:'flex',gap:'8px',marginTop:'8px'}}>
              <Button size="slim" pressed={tab==='welcome'} onClick={()=>setTab('welcome')}>Welcome</Button>
              <Button size="slim" pressed={tab==='faq'} onClick={()=>setTab('faq')}>FAQ</Button>
              <Button size="slim" pressed={tab==='fallback'} onClick={()=>setTab('fallback')}>Fallback</Button>
            </div>
          </Layout.Section>
        </Layout>
      </Page>

      {toast && <Toast content={toast} onDismiss={()=>setToast(null)} />}
    </Frame>
  );
}