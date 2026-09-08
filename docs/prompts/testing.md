# Testing Strategy Prompt Template

## Context

You are an AI assistant helping design and implement comprehensive testing strategies for the VISTA AI LMS platform. The platform uses React/Next.js frontend, FastAPI backend, PostgreSQL database, and integrates AI models for assessments and content generation.

## Testing Philosophy

### Core Principles
- **Test-Driven Development**: Write tests before or alongside code
- **Comprehensive Coverage**: Test all critical paths and edge cases
- **Automation First**: Automate all tests to enable continuous integration
- **Quality Over Quantity**: Focus on meaningful, high-quality tests
- **Continuous Improvement**: Regularly improve test strategies and coverage

### Testing Pyramid
```
    E2E Tests (10%)
   ─────────────────
  Integration Tests (20%)
 ─────────────────────────
Unit Tests (70%)
───────────────────────────
```

### Test Categories
- **Unit Tests**: Test individual functions, components, and modules
- **Integration Tests**: Test interactions between components and services
- **End-to-End Tests**: Test complete user workflows
- **Performance Tests**: Test system performance under load
- **Security Tests**: Test security vulnerabilities and controls
- **AI Tests**: Test AI model integration and behavior

## Frontend Testing Strategy

### Unit Testing Framework
- **Primary Framework**: Jest with React Testing Library
- **Component Testing**: React Testing Library for React components
- **Hook Testing**: React Hook Testing Library for custom hooks
- **Mocking**: Jest mocks for external dependencies
- **Coverage**: Minimum 80% code coverage requirement

### Component Testing Template
```typescript
// Component testing template
import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe, toHaveNoViolations } from 'jest-axe';
import Component from './Component';

// Extend Jest matchers
expect.extend(toHaveNoViolations);

// Mock dependencies
jest.mock('./useCustomHook', () => ({
  useCustomHook: () => ({
    data: { test: 'data' },
    loading: false,
    error: null,
    actions: {
      updateData: jest.fn(),
    },
  }),
}));

jest.mock('./api', () => ({
  apiService: {
    fetchData: jest.fn(),
  },
}));

describe('Component', () => {
  const defaultProps = {
    title: 'Test Component',
    onSubmit: jest.fn(),
  };

  // Setup and teardown
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Rendering tests
  describe('Rendering', () => {
    it('should render component correctly', () => {
      render(<Component {...defaultProps} />);
      
      expect(screen.getByText('Test Component')).toBeInTheDocument();
    });

    it('should render with custom className', () => {
      render(<Component {...defaultProps} className="custom-class" />);
      
      const container = screen.getByTestId('component-container');
      expect(container).toHaveClass('custom-class');
    });

    it('should be accessible', async () => {
      const { container } = render(<Component {...defaultProps} />);
      const results = await axe(container);
      
      expect(results).toHaveNoViolations();
    });
  });

  // Interaction tests
  describe('User Interactions', () => {
    it('should handle button click', async () => {
      const user = userEvent.setup();
      render(<Component {...defaultProps} />);
      
      const button = screen.getByRole('button', { name: /submit/i });
      await user.click(button);
      
      expect(defaultProps.onSubmit).toHaveBeenCalledTimes(1);
    });

    it('should handle form submission', async () => {
      const user = userEvent.setup();
      render(<Component {...defaultProps} />);
      
      // Fill form fields
      await user.type(screen.getByLabelText(/name/i), 'John Doe');
      await user.type(screen.getByLabelText(/email/i), 'john@example.com');
      
      // Submit form
      await user.click(screen.getByRole('button', { name: /submit/i }));
      
      expect(defaultProps.onSubmit).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
      });
    });
  });

  // State management tests
  describe('State Management', () => {
    it('should update state when prop changes', () => {
      const { rerender } = render(<Component {...defaultProps} />);
      
      expect(screen.getByText('Test Component')).toBeInTheDocument();
      
      rerender(<Component {...defaultProps} title="Updated Title" />);
      
      expect(screen.getByText('Updated Title')).toBeInTheDocument();
    });

    it('should handle loading state', () => {
      render(<Component {...defaultProps} loading />);
      
      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(screen.getByRole('button')).toBeDisabled();
    });
  });

  // Error handling tests
  describe('Error Handling', () => {
    it('should display error message when error prop is provided', () => {
      render(<Component {...defaultProps} error="Something went wrong" />);
      
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should handle API errors gracefully', async () => {
      const mockError = new Error('API Error');
      jest.spyOn(console, 'error').mockImplementation();
      
      render(<Component {...defaultProps} />);
      
      // Simulate API error
      fireEvent.error(window, new ErrorEvent('error', { error: mockError }));
      
      await waitFor(() => {
        expect(screen.getByText(/an error occurred/i)).toBeInTheDocument();
      });
    });
  });

  // Edge case tests
  describe('Edge Cases', () => {
    it('should handle empty data', () => {
      render(<Component {...defaultProps} data={[]} />);
      
      expect(screen.getByText('No data available')).toBeInTheDocument();
    });

    it('should handle very long text', () => {
      const longText = 'A'.repeat(1000);
      render(<Component {...defaultProps} description={longText} />);
      
      const description = screen.getByTestId('description');
      expect(description).toBeInTheDocument();
    });
  });

  // Performance tests
  describe('Performance', () => {
    it('should render quickly', () => {
      const startTime = performance.now();
      
      render(<Component {...defaultProps} />);
      
      const endTime = performance.now();
      expect(endTime - startTime).toBeLessThan(100); // 100ms threshold
    });
  });
});
```

### Hook Testing Template
```typescript
// Hook testing template
import { renderHook, act } from '@testing-library/react';
import useCustomHook from './useCustomHook';
import { apiService } from './api';

// Mock API service
jest.mock('./api');
const mockApiService = apiService as jest.Mocked<typeof apiService>;

describe('useCustomHook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Initial state tests
  describe('Initial State', () => {
    it('should return initial state', () => {
      const { result } = renderHook(() => useCustomHook());
      
      expect(result.current.data).toBe(null);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });
  });

  // Action tests
  describe('Actions', () => {
    it('should fetch data successfully', async () => {
      const mockData = { id: 1, name: 'Test Data' };
      mockApiService.fetchData.mockResolvedValue(mockData);
      
      const { result } = renderHook(() => useCustomHook());
      
      await act(async () => {
        await result.current.actions.fetchData();
      });
      
      expect(result.current.data).toEqual(mockData);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(null);
    });

    it('should handle fetch error', async () => {
      const mockError = new Error('Fetch failed');
      mockApiService.fetchData.mockRejectedValue(mockError);
      
      const { result } = renderHook(() => useCustomHook());
      
      await act(async () => {
        await result.current.actions.fetchData();
      });
      
      expect(result.current.data).toBe(null);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBe(mockError.message);
    });
  });

  // Dependency tests
  describe('Dependencies', () => {
    it('should re-fetch when dependencies change', async () => {
      const mockData = { id: 1, name: 'Test Data' };
      mockApiService.fetchData.mockResolvedValue(mockData);
      
      const { result, rerender } = renderHook(
        ({ id }) => useCustomHook(id),
        { initialProps: { id: 1 } }
      );
      
      await act(async () => {
        await result.current.actions.fetchData();
      });
      
      expect(mockApiService.fetchData).toHaveBeenCalledTimes(1);
      
      // Change dependency
      rerender({ id: 2 });
      
      await act(async () => {
        await result.current.actions.fetchData();
      });
      
      expect(mockApiService.fetchData).toHaveBeenCalledTimes(2);
    });
  });
});
```

## Backend Testing Strategy

### Unit Testing Framework
- **Primary Framework**: pytest with async support
- **Database Testing**: pytest-postgresql for in-memory database
- **Mocking**: unittest.mock for external dependencies
- **Coverage**: pytest-cov for coverage reporting
- **Fixtures**: pytest fixtures for test data setup

### Service Testing Template
```python
# Service testing template
import pytest
from unittest.mock import AsyncMock, patch
from uuid import uuid4

from app.services.lesson_service import LessonService
from app.repositories.lesson_repository import LessonRepository
from app.models.lesson import Lesson
from app.exceptions import LessonNotFoundError, AccessDeniedError

class TestLessonService:
    """Test suite for LessonService"""
    
    @pytest.fixture
    def lesson_service(self):
        """Create lesson service instance"""
        mock_repository = AsyncMock(spec=LessonRepository)
        return LessonService(mock_repository)
    
    @pytest.fixture
    def sample_lesson(self):
        """Create sample lesson data"""
        return Lesson(
            id=uuid4(),
            title="Test Lesson",
            description="Test Description",
            duration=30,
            level="A1",
            language="English"
        )
    
    @pytest.fixture
    def sample_user(self):
        """Create sample user data"""
        return {
            "id": uuid4(),
            "role": "STUDENT",
            "language": "English",
            "level": "A1"
        }
    
    # Success tests
    @pytest.mark.asyncio
    async def test_get_lesson_success(self, lesson_service, sample_lesson, sample_user):
        """Test successful lesson retrieval"""
        # Arrange
        lesson_service.repository.get_by_id.return_value = sample_lesson
        
        # Act
        result = await lesson_service.get_lesson(sample_lesson.id, sample_user["id"])
        
        # Assert
        assert result == sample_lesson
        lesson_service.repository.get_by_id.assert_called_once_with(sample_lesson.id)
    
    @pytest.mark.asyncio
    async def test_create_lesson_success(self, lesson_service, sample_user):
        """Test successful lesson creation"""
        # Arrange
        lesson_data = {
            "title": "New Lesson",
            "description": "New Description",
            "duration": 45,
            "level": "A1",
            "language": "English"
        }
        
        created_lesson = Lesson(id=uuid4(), **lesson_data)
        lesson_service.repository.create.return_value = created_lesson
        
        # Act
        result = await lesson_service.create_lesson(lesson_data, sample_user["id"])
        
        # Assert
        assert result == created_lesson
        lesson_service.repository.create.assert_called_once_with(lesson_data)
    
    # Error handling tests
    @pytest.mark.asyncio
    async def test_get_lesson_not_found(self, lesson_service, sample_user):
        """Test lesson not found error"""
        # Arrange
        lesson_service.repository.get_by_id.return_value = None
        
        # Act & Assert
        with pytest.raises(LessonNotFoundError):
            await lesson_service.get_lesson(uuid4(), sample_user["id"])
    
    @pytest.mark.asyncio
    async def test_create_lesson_validation_error(self, lesson_service, sample_user):
        """Test validation error on lesson creation"""
        # Arrange
        invalid_data = {
            "title": "",  # Invalid: empty title
            "description": "Description",
            "duration": -1,  # Invalid: negative duration
            "level": "INVALID",  # Invalid: wrong level
            "language": "English"
        }
        
        # Act & Assert
        with pytest.raises(ValidationError):
            await lesson_service.create_lesson(invalid_data, sample_user["id"])
    
    # Permission tests
    @pytest.mark.asyncio
    async def test_get_lesson_access_denied(self, lesson_service, sample_lesson, sample_user):
        """Test access denied for different language"""
        # Arrange
        sample_lesson.language = "French"  # Different from user language
        lesson_service.repository.get_by_id.return_value = sample_lesson
        
        # Act & Assert
        with pytest.raises(AccessDeniedError):
            await lesson_service.get_lesson(sample_lesson.id, sample_user["id"])
    
    # Integration tests
    @pytest.mark.asyncio
    async def test_lesson_workflow(self, lesson_service, sample_lesson, sample_user):
        """Test complete lesson workflow"""
        # Arrange
        lesson_service.repository.get_by_id.return_value = sample_lesson
        lesson_service.repository.update.return_value = sample_lesson
        
        # Act
        retrieved = await lesson_service.get_lesson(sample_lesson.id, sample_user["id"])
        updated = await lesson_service.update_lesson(
            sample_lesson.id, 
            {"title": "Updated Title"}, 
            sample_user["id"]
        )
        
        # Assert
        assert retrieved == sample_lesson
        assert updated.title == "Updated Title"
    
    # Performance tests
    @pytest.mark.asyncio
    async def test_get_lesson_performance(self, lesson_service, sample_lesson, sample_user):
        """Test lesson retrieval performance"""
        import time
        
        # Arrange
        lesson_service.repository.get_by_id.return_value = sample_lesson
        
        # Act
        start_time = time.time()
        result = await lesson_service.get_lesson(sample_lesson.id, sample_user["id"])
        end_time = time.time()
        
        # Assert
        assert result == sample_lesson
        assert end_time - start_time < 0.1  # 100ms threshold
```

### API Endpoint Testing Template
```python
# API endpoint testing template
import pytest
from httpx import AsyncClient
from uuid import uuid4

from app.main import app
from app.models.user import User
from app.models.lesson import Lesson

class TestLessonEndpoints:
    """Test suite for lesson endpoints"""
    
    @pytest.fixture
    async def client(self):
        """Create test client"""
        async with AsyncClient(app=app, base_url="http://test") as client:
            yield client
    
    @pytest.fixture
    async def auth_headers(self, client):
        """Create authenticated user and get headers"""
        # Create test user
        user_data = {
            "email": "test@example.com",
            "password": "testpassword",
            "role": "STUDENT"
        }
        
        response = await client.post("/api/v1/auth/register", json=user_data)
        user = response.json()
        
        # Login and get token
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        response = await client.post("/api/v1/auth/login", json=login_data)
        token = response.json()["access_token"]
        
        return {"Authorization": f"Bearer {token}"}
    
    @pytest.fixture
    async def sample_lesson(self, client, auth_headers):
        """Create sample lesson for testing"""
        lesson_data = {
            "title": "Test Lesson",
            "description": "Test Description",
            "duration": 30,
            "level": "A1",
            "language": "English"
        }
        
        response = await client.post(
            "/api/v1/lessons",
            json=lesson_data,
            headers=auth_headers
        )
        
        return response.json()
    
    # Success tests
    @pytest.mark.asyncio
    async def test_get_lesson_success(self, client, auth_headers, sample_lesson):
        """Test successful lesson retrieval"""
        response = await client.get(
            f"/api/v1/lessons/{sample_lesson['id']}",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == sample_lesson["id"]
        assert data["title"] == sample_lesson["title"]
    
    @pytest.mark.asyncio
    async def test_create_lesson_success(self, client, auth_headers):
        """Test successful lesson creation"""
        lesson_data = {
            "title": "New Lesson",
            "description": "New Description",
            "duration": 45,
            "level": "A1",
            "language": "English"
        }
        
        response = await client.post(
            "/api/v1/lessons",
            json=lesson_data,
            headers=auth_headers
        )
        
        assert response.status_code == 201
        data = response.json()
        assert data["title"] == lesson_data["title"]
        assert data["description"] == lesson_data["description"]
    
    # Error handling tests
    @pytest.mark.asyncio
    async def test_get_lesson_not_found(self, client, auth_headers):
        """Test lesson not found error"""
        response = await client.get(
            f"/api/v1/lessons/{uuid4()}",
            headers=auth_headers
        )
        
        assert response.status_code == 404
        data = response.json()
        assert data["error"]["code"] == "NOT_FOUND"
    
    @pytest.mark.asyncio
    async def test_create_lesson_validation_error(self, client, auth_headers):
        """Test validation error on lesson creation"""
        invalid_data = {
            "title": "",  # Invalid
            "description": "Description",
            "duration": -1,  # Invalid
            "level": "INVALID",  # Invalid
            "language": "English"
        }
        
        response = await client.post(
            "/api/v1/lessons",
            json=invalid_data,
            headers=auth_headers
        )
        
        assert response.status_code == 400
        data = response.json()
        assert data["error"]["code"] == "VALIDATION_ERROR"
        assert len(data["error"]["details"]) > 0
    
    # Authentication tests
    @pytest.mark.asyncio
    async def test_unauthorized_access(self, client):
        """Test unauthorized access"""
        response = await client.get("/api/v1/lessons")
        
        assert response.status_code == 401
    
    # Performance tests
    @pytest.mark.asyncio
    async def test_get_lessons_performance(self, client, auth_headers):
        """Test lessons list performance"""
        import time
        
        start_time = time.time()
        response = await client.get("/api/v1/lessons", headers=auth_headers)
        end_time = time.time()
        
        assert response.status_code == 200
        assert end_time - start_time < 0.5  # 500ms threshold
```

## AI Testing Strategy

### AI Model Testing Framework
- **Unit Testing**: Test individual AI service methods
- **Integration Testing**: Test AI model integration
- **Mock Testing**: Mock AI responses for consistent testing
- **Performance Testing**: Test AI response times and costs
- **Quality Testing**: Test AI response quality and accuracy

### AI Service Testing Template
```typescript
// AI service testing template
import { AIService } from './AIService';
import { MockAIModel } from '../test/MockAIModel';

describe('AIService', () => {
  let aiService: AIService;
  let mockModel: MockAIModel;

  beforeEach(() => {
    mockModel = new MockAIModel();
    aiService = new AIService(mockModel);
  });

  // Speech assessment tests
  describe('Speech Assessment', () => {
    it('should assess speaking attempt successfully', async () => {
      // Arrange
      const audioData = Buffer.from('test audio data');
      const criteria = {
        language: 'en',
        level: 'intermediate',
        criteria: ['pronunciation', 'fluency', 'grammar']
      };
      
      const expectedScore = {
        overall: 85,
        pronunciation: 80,
        fluency: 90,
        grammar: 85,
        feedback: 'Good pronunciation, work on fluency'
      };
      
      mockModel.setResponse(expectedScore);
      
      // Act
      const result = await aiService.assessSpeakingAttempt(audioData, criteria);
      
      // Assert
      expect(result).toEqual(expectedScore);
      expect(mockModel.generate).toHaveBeenCalledWith(
        expect.stringContaining('speech assessment'),
        expect.objectContaining(criteria)
      );
    });

    it('should handle audio input validation', async () => {
      // Arrange
      const invalidAudio = Buffer.alloc(0); // Empty audio
      const criteria = { language: 'en', level: 'intermediate' };
      
      // Act & Assert
      await expect(
        aiService.assessSpeakingAttempt(invalidAudio, criteria)
      ).rejects.toThrow('Invalid audio input');
    });

    it('should use fallback when AI model fails', async () => {
      // Arrange
      const audioData = Buffer.from('test audio data');
      const criteria = { language: 'en', level: 'intermediate' };
      
      mockModel.setError(new Error('AI model failed'));
      
      // Act
      const result = await aiService.assessSpeakingAttempt(audioData, criteria);
      
      // Assert
      expect(result.score).toBe(null);
      expect(result.requiresHumanReview).toBe(true);
      expect(result.feedback).toContain('queued for human review');
    });
  });

  // Content generation tests
  describe('Content Generation', () => {
    it('should generate lesson content successfully', async () => {
      // Arrange
      const topic = 'Basic Greetings';
      const level = 'A1';
      const language = 'English';
      
      const expectedContent = {
        title: 'Basic Greetings',
        description: 'Learn basic English greetings',
        content: [
          {
            type: 'text',
            text: 'Hello, how are you?'
          },
          {
            type: 'example',
            phrase: 'Good morning',
            translation: 'Buenos días'
          }
        ]
      };
      
      mockModel.setResponse(expectedContent);
      
      // Act
      const result = await aiService.generateLessonContent(topic, level, language);
      
      // Assert
      expect(result).toEqual(expectedContent);
      expect(mockModel.generate).toHaveBeenCalledWith(
        expect.stringContaining('lesson content'),
        expect.objectContaining({ topic, level, language })
      );
    });

    it('should validate generated content', async () => {
      // Arrange
      const topic = 'Invalid Topic';
      const level = 'A1';
      const language = 'English';
      
      const invalidContent = {
        title: '',  // Invalid: empty title
        content: []  // Invalid: empty content
      };
      
      mockModel.setResponse(invalidContent);
      
      // Act & Assert
      await expect(
        aiService.generateLessonContent(topic, level, language)
      ).rejects.toThrow('Generated content validation failed');
    });
  });

  // Cost optimization tests
  describe('Cost Optimization', () => {
    it('should use cache for repeated requests', async () => {
      // Arrange
      const audioData = Buffer.from('test audio data');
      const criteria = { language: 'en', level: 'intermediate' };
      
      const expectedScore = { overall: 85 };
      mockModel.setResponse(expectedScore);
      
      // Act
      const result1 = await aiService.assessSpeakingAttempt(audioData, criteria);
      const result2 = await aiService.assessSpeakingAttempt(audioData, criteria);
      
      // Assert
      expect(result1).toEqual(result2);
      expect(mockModel.generate).toHaveBeenCalledTimes(1); // Called only once due to cache
    });

    it('should track usage metrics', async () => {
      // Arrange
      const audioData = Buffer.from('test audio data');
      const criteria = { language: 'en', level: 'intermediate' };
      
      mockModel.setResponse({ overall: 85 });
      mockModel.setUsage({ tokens: 100, cost: 0.002 });
      
      // Act
      await aiService.assessSpeakingAttempt(audioData, criteria);
      
      // Assert
      expect(aiService.getUsageMetrics()).toEqual({
        totalTokens: 100,
        totalCost: 0.002,
        requestsCount: 1
      });
    });
  });

  // Performance tests
  describe('Performance', () => {
    it('should complete assessment within timeout', async () => {
      // Arrange
      const audioData = Buffer.from('test audio data');
      const criteria = { language: 'en', level: 'intermediate' };
      
      mockModel.setResponse({ overall: 85 });
      mockModel.setDelay(100); // 100ms delay
      
      // Act
      const startTime = Date.now();
      const result = await aiService.assessSpeakingAttempt(audioData, criteria);
      const endTime = Date.now();
      
      // Assert
      expect(result).toEqual({ overall: 85 });
      expect(endTime - startTime).toBeLessThan(5000); // 5 second timeout
    });

    it('should handle concurrent requests', async () => {
      // Arrange
      const audioData = Buffer.from('test audio data');
      const criteria = { language: 'en', level: 'intermediate' };
      
      mockModel.setResponse({ overall: 85 });
      
      // Act
      const promises = Array.from({ length: 10 }, () =>
        aiService.assessSpeakingAttempt(audioData, criteria)
      );
      
      const results = await Promise.all(promises);
      
      // Assert
      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toEqual({ overall: 85 });
      });
    });
  });
});
```

## Integration Testing Strategy

### Frontend-Backend Integration
- **API Integration**: Test frontend-backend API communication
- **Data Flow**: Test complete data flow from UI to database
- **Error Handling**: Test error handling across layers
- **Authentication**: Test authentication and authorization flow
- **Real-time Features**: Test WebSocket connections and real-time updates

### Database Integration Testing
```python
# Database integration testing template
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.models.base import Base
from app.models.user import User
from app.models.lesson import Lesson
from app.repositories.user_repository import UserRepository

@pytest.fixture(scope="function")
def db_session():
    """Create test database session"""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    
    Session = sessionmaker(bind=engine)
    session = Session()
    
    yield session
    
    session.close()

class TestUserRepositoryIntegration:
    """Integration tests for UserRepository"""
    
    @pytest.fixture
    def user_repository(self, db_session):
        """Create user repository with test session"""
        return UserRepository(db_session)
    
    @pytest.fixture
    def sample_user(self):
        """Create sample user data"""
        return User(
            email="test@example.com",
            name="Test User",
            role="STUDENT",
            level="A1",
            language="English"
        )
    
    def test_create_and_retrieve_user(self, user_repository, sample_user, db_session):
        """Test user creation and retrieval"""
        # Act
        created_user = user_repository.create(sample_user)
        retrieved_user = user_repository.get_by_id(created_user.id)
        
        # Assert
        assert created_user.id is not None
        assert retrieved_user.id == created_user.id
        assert retrieved_user.email == sample_user.email
    
    def test_user_relationships(self, user_repository, sample_user, db_session):
        """Test user relationships with lessons"""
        # Create user
        user = user_repository.create(sample_user)
        
        # Create associated lessons
        lesson1 = Lesson(
            title="Lesson 1",
            description="Description 1",
            level="A1",
            language="English"
        )
        lesson2 = Lesson(
            title="Lesson 2",
            description="Description 2",
            level="A1",
            language="English"
        )
        
        db_session.add_all([lesson1, lesson2])
        db_session.commit()
        
        # Test relationship
        user_with_lessons = user_repository.get_with_lessons(user.id)
        
        assert len(user_with_lessons.lessons) == 2
        assert user_with_lessons.lessons[0].title == "Lesson 1"
```

## End-to-End Testing Strategy

### E2E Testing Framework
- **Primary Framework**: Playwright for cross-browser E2E testing
- **Test Organization**: Feature-based test organization
- **Page Object Model**: Page objects for maintainable tests
- **Test Data**: Test data factories and fixtures
- **Parallel Execution**: Parallel test execution for speed

### E2E Test Template
```typescript
// E2E testing template
import { test, expect, Page } from '@playwright/test';

// Page objects
class LoginPage {
  constructor(private page: Page) {}
  
  async goto() {
    await this.page.goto('/login');
  }
  
  async login(email: string, password: string) {
    await this.page.fill('[data-testid="email-input"]', email);
    await this.page.fill('[data-testid="password-input"]', password);
    await this.page.click('[data-testid="login-button"]');
  }
  
  async getErrorMessage() {
    return this.page.locator('[data-testid="error-message"]');
  }
}

class LessonPage {
  constructor(private page: Page) {}
  
  async goto(lessonId: string) {
    await this.page.goto(`/lessons/${lessonId}`);
  }
  
  async startLesson() {
    await this.page.click('[data-testid="start-lesson-button"]');
  }
  
  async completeLesson() {
    await this.page.click('[data-testid="complete-lesson-button"]');
  }
  
  async getProgress() {
    return this.page.locator('[data-testid="progress-bar"]');
  }
}

// Test suite
test.describe('Lesson Flow E2E', () => {
  let loginPage: LoginPage;
  let lessonPage: LessonPage;
  
  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    lessonPage = new LessonPage(page);
  });
  
  test('should complete lesson successfully', async ({ page }) => {
    // Arrange
    await loginPage.goto();
    await loginPage.login('student@example.com', 'password');
    
    // Act
    await lessonPage.goto('test-lesson-id');
    await lessonPage.startLesson();
    
    // Wait for lesson content to load
    await page.waitForSelector('[data-testid="lesson-content"]');
    
    // Complete lesson
    await lessonPage.completeLesson();
    
    // Assert
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="progress-bar"]')).toHaveAttribute('data-progress', '100');
  });
  
  test('should handle lesson errors gracefully', async ({ page }) => {
    // Arrange
    await loginPage.goto();
    await loginPage.login('student@example.com', 'password');
    
    // Act
    await lessonPage.goto('non-existent-lesson');
    
    // Assert
    await expect(page.locator('[data-testid="error-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Lesson not found');
  });
  
  test('should work across different browsers', async ({ page, browserName }) => {
    // Arrange
    await loginPage.goto();
    await loginPage.login('student@example.com', 'password');
    
    // Act
    await lessonPage.goto('test-lesson-id');
    await lessonPage.startLesson();
    
    // Assert
    await expect(page.locator('[data-testid="lesson-content"]')).toBeVisible();
    
    // Browser-specific assertions
    if (browserName === 'webkit') {
      await expect(page.locator('[data-testid="safari-specific-element"]')).toBeVisible();
    }
  });
  
  test('should handle network failures', async ({ page }) => {
    // Arrange
    await loginPage.goto();
    await loginPage.login('student@example.com', 'password');
    
    // Simulate network failure
    await page.route('**/api/lessons/**', route => route.abort());
    
    // Act
    await lessonPage.goto('test-lesson-id');
    
    // Assert
    await expect(page.locator('[data-testid="network-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();
  });
  
  test('should maintain performance standards', async ({ page }) => {
    // Arrange
    await loginPage.goto();
    await loginPage.login('student@example.com', 'password');
    
    // Act
    const startTime = Date.now();
    await lessonPage.goto('test-lesson-id');
    await lessonPage.startLesson();
    const endTime = Date.now();
    
    // Assert
    expect(endTime - startTime).toBeLessThan(3000); // 3 second threshold
  });
});
```

## Performance Testing Strategy

### Load Testing Framework
- **Primary Tool**: k6 for load testing
- **Scenarios**: Realistic user scenarios
- **Metrics**: Response times, throughput, error rates
- **Environments**: Staging environment for realistic testing
- **Monitoring**: Real-time monitoring during tests

### Load Testing Template
```javascript
// Load testing template with k6
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '2m', target: 100 }, // Ramp up to 100 users
    { duration: '5m', target: 100 }, // Stay at 100 users
    { duration: '2m', target: 200 }, // Ramp up to 200 users
    { duration: '5m', target: 200 }, // Stay at 200 users
    { duration: '2m', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests under 500ms
    http_req_failed: ['rate<0.1'],    // Error rate under 10%
    errors: ['rate<0.1'],             // Custom error rate under 10%
  },
};

const BASE_URL = 'https://staging.vista-ai.com';

export function setup() {
  // Setup code - login and get token
  const loginResponse = http.post(`${BASE_URL}/api/v1/auth/login`, {
    email: 'test@example.com',
    password: 'testpassword',
  });
  
  const token = loginResponse.json('access_token');
  
  return { token };
}

export default function(data) {
  const params = {
    headers: {
      'Authorization': `Bearer ${data.token}`,
      'Content-Type': 'application/json',
    },
  };
  
  // Test lesson list endpoint
  const lessonsResponse = http.get(`${BASE_URL}/api/v1/lessons`, params);
  const lessonsOk = check(lessonsResponse, {
    'lessons status is 200': (r) => r.status === 200,
    'lessons response time < 200ms': (r) => r.timings.duration < 200,
  });
  
  errorRate.add(!lessonsOk);
  
  // Test lesson detail endpoint
  if (lessonsResponse.json('data').length > 0) {
    const lessonId = lessonsResponse.json('data')[0].id;
    const lessonResponse = http.get(`${BASE_URL}/api/v1/lessons/${lessonId}`, params);
    const lessonOk = check(lessonResponse, {
      'lesson status is 200': (r) => r.status === 200,
      'lesson response time < 300ms': (r) => r.timings.duration < 300,
    });
    
    errorRate.add(!lessonOk);
  }
  
  // Test AI assessment endpoint
  const assessmentResponse = http.post(`${BASE_URL}/api/v1/assessments/speaking`, {
    audio_data: 'base64-encoded-audio-data',
    criteria: {
      language: 'en',
      level: 'intermediate',
    }
  }, params);
  
  const assessmentOk = check(assessmentResponse, {
    'assessment status is 200': (r) => r.status === 200,
    'assessment response time < 5000ms': (r) => r.timings.duration < 5000,
  });
  
  errorRate.add(!assessmentOk);
  
  sleep(1);
}

export function teardown(data) {
  // Cleanup code
  console.log('Load test completed');
}
```

## Security Testing Strategy

### Security Testing Framework
- **Static Analysis**: CodeQL for static security analysis
- **Dynamic Analysis**: OWASP ZAP for dynamic security testing
- **Penetration Testing**: Manual penetration testing
- **Dependency Scanning**: Snyk for dependency vulnerability scanning
- **Authentication Testing**: Test authentication and authorization

### Security Test Template
```python
# Security testing template
import pytest
from httpx import AsyncClient
from app.main import app

class TestSecurity:
    """Security test suite"""
    
    @pytest.mark.asyncio
    async def test_sql_injection_protection(self, client: AsyncClient):
        """Test SQL injection protection"""
        malicious_inputs = [
            "'; DROP TABLE users; --",
            "' OR '1'='1",
            "1' UNION SELECT * FROM users --",
        ]
        
        for malicious_input in malicious_inputs:
            response = await client.get(
                f"/api/v1/lessons?search={malicious_input}"
            )
            
            # Should not return server error
            assert response.status_code not in [500, 502]
    
    @pytest.mark.asyncio
    async def test_xss_protection(self, client: AsyncClient):
        """Test XSS protection"""
        xss_payloads = [
            "<script>alert('xss')</script>",
            "javascript:alert('xss')",
            "<img src=x onerror=alert('xss')>",
        ]
        
        for payload in xss_payloads:
            # Test in lesson creation
            response = await client.post(
                "/api/v1/lessons",
                json={
                    "title": payload,
                    "description": "Test description",
                    "duration": 30,
                    "level": "A1",
                    "language": "English"
                }
            )
            
            if response.status_code == 201:
                # Verify XSS payload is sanitized
                lesson = response.json()
                assert "<script>" not in lesson["title"]
                assert "javascript:" not in lesson["title"]
    
    @pytest.mark.asyncio
    async def test_authentication_bypass(self, client: AsyncClient):
        """Test authentication bypass protection"""
        # Try to access protected endpoint without token
        response = await client.get("/api/v1/lessons")
        
        assert response.status_code == 401
        
        # Try with invalid token
        response = await client.get(
            "/api/v1/lessons",
            headers={"Authorization": "Bearer invalid_token"}
        )
        
        assert response.status_code == 401
    
    @pytest.mark.asyncio
    async def test_authorization_enforcement(self, client: AsyncClient):
        """Test proper authorization enforcement"""
        # Login as student
        login_response = await client.post("/api/v1/auth/login", json={
            "email": "student@example.com",
            "password": "password"
        })
        
        token = login_response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Try to access admin endpoint
        response = await client.post(
            "/api/v1/admin/users",
            json={"email": "new@example.com"},
            headers=headers
        )
        
        assert response.status_code == 403
    
    @pytest.mark.asyncio
    async def test_rate_limiting(self, client: AsyncClient):
        """Test rate limiting enforcement"""
        # Make many rapid requests
        responses = []
        for _ in range(100):
            response = await client.get("/api/v1/lessons")
            responses.append(response)
        
        # Should eventually hit rate limit
        rate_limited_responses = [r for r in responses if r.status_code == 429]
        assert len(rate_limited_responses) > 0
```

## Test Data Management

### Test Data Strategy
- **Factories**: Use factory pattern for test data generation
- **Fixtures**: Use fixtures for consistent test data
- **Cleanup**: Automatic cleanup after tests
- **Isolation**: Test data isolation between tests
- **Realism**: Realistic test data for accurate testing

### Test Data Factory Template
```python
# Test data factory template
import factory
from faker import Faker
from uuid import uuid4
from app.models.user import User
from app.models.lesson import Lesson

fake = Faker()

class UserFactory(factory.Factory):
    """User factory for test data"""
    
    class Meta:
        model = User
    
    id = factory.LazyFunction(uuid4)
    email = factory.LazyFunction(lambda: fake.email())
    name = factory.LazyFunction(lambda: fake.name())
    role = factory.Iterator(['STUDENT', 'FACULTY', 'ADMIN'])
    level = factory.Iterator(['Pre-A1', 'A1'])
    language = factory.Iterator(['English', 'French', 'German'])
    password = factory.LazyFunction(lambda: fake.password())
    created_at = factory.LazyFunction(lambda: fake.date_time_this_year())
    updated_at = factory.LazyFunction(lambda: fake.date_time_this_month())

class LessonFactory(factory.Factory):
    """Lesson factory for test data"""
    
    class Meta:
        model = Lesson
    
    id = factory.LazyFunction(uuid4)
    title = factory.LazyFunction(lambda: fake.sentence(nb_words=4))
    description = factory.LazyFunction(lambda: fake.text(max_nb_chars=200))
    duration = factory.LazyFunction(lambda: fake.random_int(min=5, max=120))
    level = factory.Iterator(['Pre-A1', 'A1'])
    language = factory.Iterator(['English', 'French', 'German'])
    type = factory.Iterator(['video', 'audio', 'text', 'practice', 'assessment'])
    created_at = factory.LazyFunction(lambda: fake.date_time_this_year())
    updated_at = factory.LazyFunction(lambda: fake.date_time_this_month())

# Usage in tests
@pytest.fixture
def sample_user():
    """Create sample user for testing"""
    return UserFactory()

@pytest.fixture
def sample_lesson():
    """Create sample lesson for testing"""
    return LessonFactory()

@pytest.fixture
def multiple_lessons():
    """Create multiple lessons for testing"""
    return LessonFactory.create_batch(5)
```

## Continuous Integration Testing

### CI/CD Pipeline Testing
- **Pre-commit Hooks**: Local testing before commit
- **Pull Request Tests**: Full test suite on PR
- **Merge Tests**: Comprehensive testing on merge
- **Deployment Tests**: Pre-deployment testing
- **Production Monitoring**: Post-deployment monitoring

### GitHub Actions Testing Template
```yaml
# GitHub Actions testing workflow
name: Testing Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  frontend-tests:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run linting
      run: npm run lint
    
    - name: Run type checking
      run: npm run type-check
    
    - name: Run unit tests
      run: npm run test:unit
    
    - name: Run integration tests
      run: npm run test:integration
    
    - name: Run E2E tests
      run: npm run test:e2e
    
    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: ./coverage/lcov.info

  backend-tests:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Python
      uses: actions/setup-python@v4
      with:
        python-version: '3.11'
        cache: 'pip'
    
    - name: Install dependencies
      run: |
        pip install -r requirements.txt
        pip install -r requirements-dev.txt
    
    - name: Run linting
      run: flake8 app/
    
    - name: Run type checking
      run: mypy app/
    
    - name: Run unit tests
      run: pytest tests/unit/ -v --cov=app --cov-report=xml
    
    - name: Run integration tests
      run: pytest tests/integration/ -v
    
    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: ./coverage.xml

  security-tests:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Run security scan
      uses: securecodewarrior/github-action-add-sarif@v1
      with:
        sarif-file: 'security-scan-results.sarif'
    
    - name: Dependency vulnerability scan
      run: |
        npm audit --audit-level moderate
        safety check

  performance-tests:
    runs-on: ubuntu-latest
    needs: [frontend-tests, backend-tests]
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup k6
      run: |
        gpg -k
        sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
        echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
        sudo apt-get update
        sudo apt-get install k6
    
    - name: Run load tests
      run: k6 run tests/performance/load-test.js
    
    - name: Upload performance results
      uses: actions/upload-artifact@v3
      with:
        name: performance-results
        path: performance-results.json
```

## Testing Best Practices

### General Guidelines
- **Test Independence**: Tests should not depend on each other
- **Deterministic**: Tests should produce consistent results
- **Fast**: Tests should run quickly for fast feedback
- **Maintainable**: Tests should be easy to understand and maintain
- **Comprehensive**: Tests should cover critical functionality

### Anti-Patterns to Avoid
- **Brittle Tests**: Tests that break easily with implementation changes
- **Implementation Testing**: Testing implementation details rather than behavior
- **Test Pollution**: Tests that affect each other's state
- **Complex Setup**: Overly complex test setup and teardown
- **Missing Assertions**: Tests without proper assertions

---

**Usage Instructions**:
1. Use this template to design comprehensive testing strategies
2. Adapt testing approaches based on specific requirements
3. Maintain high test quality and coverage standards
4. Continuously improve testing strategies based on feedback

**Last Updated**: December 2025
**Review Cycle**: Monthly
**Maintainers**: QA Team & Development Team Lead
