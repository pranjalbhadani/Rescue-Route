# Hospital Route Finder

A React-based web application that uses Mapbox GL JS to display routes from a user's location to the nearest hospital. The app features an interactive map with location detection and manual coordinate entry.

## Features

- **Interactive Mapbox Map**: Visualize routes on a beautiful, interactive map
- **Geolocation Support**: Automatically detect user's current location
- **Manual Location Entry**: Enter coordinates manually if preferred
- **Route Visualization**: Display the complete route as a line on the map
- **Location Markers**: Clear markers for user location (blue) and hospital (red)
- **Responsive Design**: Works seamlessly on desktop and mobile devices
- **Error Handling**: Comprehensive error handling for API and geolocation failures

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the project root by copying the example:

```bash
cp .env.example .env
```

Then edit `.env` and add your configuration:

```env
VITE_MAPBOX_ACCESS_TOKEN=your_mapbox_token_here
VITE_BACKEND_API_URL=http://localhost:3000
```

#### Getting a Mapbox Token

1. Create a free account at [Mapbox](https://www.mapbox.com/)
2. Go to your [Account Dashboard](https://account.mapbox.com/)
3. Navigate to the "Access tokens" section
4. Copy your default public token or create a new one
5. Paste it into your `.env` file

### 3. Backend API Requirements

Your backend should implement a POST endpoint at `/route` that:

**Request Format:**
```json
{
  "lat": 40.7128,
  "lon": -74.0060
}
```

**Response Format:**
```json
{
  "route": [
    { "lat": 40.7128, "lon": -74.0060 },
    { "lat": 40.7138, "lon": -74.0070 },
    ...
  ],
  "hospital": { "lat": 40.7580, "lon": -73.9855 }
}
```

- `route`: Array of coordinate objects representing the path
- `hospital` (optional): Coordinates of the destination hospital

### 4. Run the Application

Development mode:
```bash
npm run dev
```

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── LocationForm.tsx    # Form for location input and detection
│   └── MapView.tsx         # Mapbox map component with route visualization
├── services/
│   └── routeApi.ts         # API service for backend communication
├── App.tsx                 # Main application component
├── main.tsx                # Application entry point
└── index.css               # Global styles (Tailwind)
```

## How It Works

1. **Location Input**: User can either:
   - Click "Use My Location" to auto-detect their position
   - Manually enter latitude and longitude coordinates

2. **Route Fetching**: When location is submitted:
   - App sends POST request to backend `/route` endpoint
   - Backend returns route data with waypoints and hospital location

3. **Map Visualization**:
   - User location marked with blue circle
   - Hospital location marked with red circle containing "H"
   - Route drawn as blue line connecting waypoints
   - Map automatically adjusts to show entire route

4. **Error Handling**:
   - Network errors are caught and displayed
   - Invalid coordinates are validated
   - Geolocation failures show helpful messages

## Technologies Used

- **React 18**: UI framework
- **TypeScript**: Type safety and better developer experience
- **Mapbox GL JS**: Interactive map rendering
- **Tailwind CSS**: Utility-first styling
- **Vite**: Fast build tool and dev server
- **Lucide React**: Beautiful icon library

## Browser Compatibility

The geolocation feature requires:
- HTTPS connection (or localhost for development)
- Browser with Geolocation API support (all modern browsers)
- User permission to access location

## Troubleshooting

**Map not displaying:**
- Verify your Mapbox token is set correctly in `.env`
- Check browser console for errors
- Ensure the token has the correct permissions

**Route not loading:**
- Confirm backend API is running at the configured URL
- Check backend logs for errors
- Verify the response format matches the expected structure

**Geolocation not working:**
- Ensure you're using HTTPS or localhost
- Check that browser permissions are granted
- Some browsers require user interaction before geolocation

## License

MIT
