
export enum StepStatus {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED'
}

export interface RoadmapStep {
  id: number;
  title: string;
  description: string;
  details: string[];
  codeSnippet?: string;
  status: StepStatus;
  category: 'planning' | 'setup' | 'development' | 'automation' | 'launch' | 'testing';
  imageUrl?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface AutomationCommand {
  phrase: string;
  action: string;
  category: string;
}

export interface PhoneIntent {
  action: string;
  target: string;
  value?: string | number;
  confidence: number;
  explanation: string;
}
