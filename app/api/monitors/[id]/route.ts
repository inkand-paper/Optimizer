import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getTokenFromRequest } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const decoded = await getTokenFromRequest(request);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { role: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const monitor = await prisma.monitor.findUnique({
      where: { id },
      include: {
        checks: {
          orderBy: { createdAt: 'desc' },
          take: 50 // Last 50 checks for history
        },
        user: {
          select: {
            id: true,
            name: true,
            webhooks: {
              select: {
                id: true,
                url: true,
                events: true,
                createdAt: true,
              },
            },
          },
        }
      }
    });

    if (!monitor) {
      return NextResponse.json({ error: 'Monitor not found' }, { status: 404 });
    }

    const isOwner = monitor.userId === decoded.userId;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    return NextResponse.json({ success: true, monitor });
  } catch (error) {
    console.error('Fetch monitor details error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const decoded = await getTokenFromRequest(request);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Fetch the user from the database to get their REAL, CURRENT role
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { role: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    // Verify ownership or Admin status
    const monitor = await prisma.monitor.findUnique({ 
      where: { id },
      include: { user: true }
    });

    if (!monitor) {
      return NextResponse.json({ error: 'Monitor not found' }, { status: 404 });
    }

    const isOwner = monitor.userId === decoded.userId;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      console.warn(`[SECURITY] Unauthorized delete attempt by ${decoded.email} on monitor ${id}`);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Clean up related checks first (just to be safe, though Cascade should handle it)
    await prisma.check.deleteMany({ where: { monitorId: id } });
    
    // Delete the monitor
    await prisma.monitor.delete({ where: { id } });

    console.log(`[MONITOR] Deleted by ${isAdmin ? 'ADMIN' : 'OWNER'}: ${monitor.name} (${id})`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete monitor error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const decoded = await getTokenFromRequest(request);
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Fetch the user from the database to get their REAL, CURRENT role
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { role: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    const body = await request.json();
    const rawName = body?.name;

    if (!rawName || typeof rawName !== 'string' || !rawName.trim() || rawName.trim().length > 100) {
      return NextResponse.json({ error: 'Valid name (1-100 chars) is required' }, { status: 400 });
    }
    const name = rawName.trim();

    // Verify ownership or Admin status
    const monitor = await prisma.monitor.findUnique({ where: { id } });
    
    if (!monitor) {
      return NextResponse.json({ error: 'Monitor not found' }, { status: 404 });
    }

    const isOwner = monitor.userId === decoded.userId;
    const isAdmin = user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const updated = await prisma.monitor.update({
      where: { id },
      data: { name }
    });

    return NextResponse.json({ success: true, monitor: updated });
  } catch (error) {
    console.error('Update monitor error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
