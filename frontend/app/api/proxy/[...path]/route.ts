import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(request, path);
}

async function proxyRequest(request: NextRequest, path: string[]) {
  const backendUrl = `http://localhost:8000/${path.join('/')}`;
  const searchParams = request.nextUrl.searchParams.toString();
  const url = searchParams ? `${backendUrl}?${searchParams}` : backendUrl;

  try {
    // Handle request body based on content type
    let body: string | FormData | undefined = undefined;
    
    if (!['GET', 'HEAD', 'DELETE'].includes(request.method)) {
      const contentType = request.headers.get('content-type') || '';
      
      // For file uploads (multipart/form-data), pass FormData directly
      if (contentType.includes('multipart/form-data')) {
        body = await request.formData();
      } else {
        // For JSON/text, convert to text
        body = await request.text();
      }
    }

    const headers: HeadersInit = {};
    request.headers.forEach((value, key) => {
      // Forward headers but skip content-type for multipart (fetch sets it automatically with boundary)
      if (!key.toLowerCase().startsWith('host') && 
          !key.toLowerCase().startsWith('connection') &&
          !(body instanceof FormData && key.toLowerCase() === 'content-type')) {
        headers[key] = value;
      }
    });

    // CRITICAL: fetch() with FormData doesn't automatically include credentials
    // We need to pass credentials: 'include' to ensure cookies are sent
    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
      body,
      credentials: 'include', // Ensure cookies are sent
    };

    const response = await fetch(url, fetchOptions);

    const responseHeaders: HeadersInit = {};
    response.headers.forEach((value, key) => {
      // Forward all headers including Set-Cookie for HttpOnly auth
      responseHeaders[key] = value;
    });

    const responseBody = await response.text();

    return new NextResponse(responseBody, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Backend connection failed' },
      { status: 502 }
    );
  }
}
