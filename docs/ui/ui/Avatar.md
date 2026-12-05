# Avatar Component

A reusable Avatar component that displays user images with automatic fallback to colored initials.

## Features

- **Image Display**: Shows user profile images when available
- **Automatic Fallback**: Displays colored initials when no image is provided or if image fails to load
- **Consistent Colors**: Generates consistent background colors based on user names
- **Multiple Sizes**: Supports 4 size variants (sm, md, lg, xl)
- **Customizable**: Accepts custom className for additional styling

## Usage

### Basic Usage

```tsx
import { Avatar } from '@/components/ui/Avatar';

// With image
<Avatar 
  src="https://example.com/user.jpg"
  name="John Doe"
  alt="User avatar"
/>

// Without image (shows initials)
<Avatar 
  name="John Doe"
/>
```

### Size Variants

```tsx
<Avatar name="John Doe" size="sm" />  {/* 24x24px */}
<Avatar name="John Doe" size="md" />  {/* 32x32px - default */}
<Avatar name="John Doe" size="lg" />  {/* 40x40px */}
<Avatar name="John Doe" size="xl" />  {/* 48x48px */}
```

### With Custom Styling

```tsx
<Avatar 
  name="John Doe"
  src="https://example.com/user.jpg"
  className="border-2 border-white shadow-lg"
/>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `src` | `string` | `undefined` | URL of the user's profile image |
| `alt` | `string` | `'User avatar'` | Alt text for the image |
| `name` | `string` | `'User'` | User's name (used for generating initials) |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl'` | `'md'` | Size of the avatar |
| `className` | `string` | `''` | Additional CSS classes |

## How It Works

1. **Image Loading**: If `src` is provided, the component attempts to load the image
2. **Error Handling**: If the image fails to load, it automatically falls back to initials
3. **Initials Generation**: Takes the first letter of the first two words in the name
4. **Color Generation**: Creates a consistent color based on the name's character codes
