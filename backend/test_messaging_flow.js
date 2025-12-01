// Using built-in fetch

const PORTS = [4000, 4001, 4002, 4003];
let API_URL = '';

async function findActivePort() {
  for (const port of PORTS) {
    try {
      const res = await fetch(`http://localhost:${port}/api/auth/check-username?username=test`);
      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        console.log(`Found active API at port ${port}`);
        return `http://localhost:${port}/api`;
      }
    } catch (e) {
      // ignore connection refused
    }
  }
  throw new Error('No active API found');
}

async function registerUser(username) {
  const res = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: `${username}@example.com`,
      password: 'password123',
      username: username,
      displayName: username
    })
  });
  const data = await res.json();
  if (data.token) return data;
  
  // If already exists, login
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifier: `${username}@example.com`,
      password: 'password123'
    })
  });
  return await loginRes.json();
}

async function run() {
  console.log('--- Starting Messaging Verification ---');
  API_URL = await findActivePort();

  // 1. Setup Users
  console.log('1. Setting up users...');
  const userA = await registerUser('messagerA');
  const userB = await registerUser('messagerB');
  
  if (!userA.token || !userB.token) {
    console.error('Failed to get tokens', { userA, userB });
    return;
  }
  console.log('Users ready:', userA.user.username, userB.user.username);

  // 2. Test Threads
  console.log('\n2. Testing Threads...');
  
  // A creates thread with B
  const createThreadRes = await fetch(`${API_URL}/threads`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userA.token}`
    },
    body: JSON.stringify({
      recipientId: userB.user.id,
      subject: 'Test Thread Subject',
      content: 'Hello from Thread A',
      problemId: 'a625cedc-d787-495c-9d6b-84c5e5a20567'
    })
  });
  const threadData = await createThreadRes.json();
  console.log('Create Thread:', createThreadRes.status, threadData.thread ? 'Success' : 'Fail');
  
  if (!threadData.thread) return;
  const threadId = threadData.thread.id;

  // B replies
  const replyRes = await fetch(`${API_URL}/threads/${threadId}/reply`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userB.token}`
    },
    body: JSON.stringify({
      content: 'Reply from B'
    })
  });
  const replyData = await replyRes.json();
  console.log('Reply Thread:', replyRes.status, replyData.message ? 'Success' : 'Fail');

  // A views thread
  const viewThreadRes = await fetch(`${API_URL}/threads/${threadId}`, {
    headers: { 'Authorization': `Bearer ${userA.token}` }
  });
  const viewData = await viewThreadRes.json();
  console.log('View Thread:', viewThreadRes.status, viewData.thread?.messages.length === 2 ? 'Success (2 messages)' : 'Fail');
  console.log('Check Attachment:', viewData.thread?.messages[0].problemId ? 'Success (Problem Attached)' : 'Fail');


  // 3. Test Chats
  console.log('\n3. Testing Chats...');

  // A gets/creates chat with B
  const getChatRes = await fetch(`${API_URL}/chats/${userB.user.id}`, {
    headers: { 'Authorization': `Bearer ${userA.token}` }
  });
  const chatData = await getChatRes.json();
  console.log('Get/Create Chat:', getChatRes.status, chatData.chat ? 'Success' : 'Fail');

  if (!chatData.chat) return;
  const chatId = chatData.chat.id;

  // A sends message
  const sendChatRes = await fetch(`${API_URL}/chats/${chatId}/messages`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${userA.token}`
    },
    body: JSON.stringify({
      content: 'Instant message from A'
    })
  });
  const sendChatData = await sendChatRes.json();
  console.log('Send Chat Message:', sendChatRes.status, sendChatData.message ? 'Success' : 'Fail');

  // B lists chats
  const listChatsRes = await fetch(`${API_URL}/chats`, {
    headers: { 'Authorization': `Bearer ${userB.token}` }
  });
  const listChatsData = await listChatsRes.json();
  const foundChat = listChatsData.chats?.find(c => c.id === chatId);
  console.log('List Chats (B):', listChatsRes.status, foundChat ? 'Success' : 'Fail');

  // 4. Test Notifications & Unread Count
  console.log('\n4. Testing Notifications & Unread Count...');

  // Check B's notifications (should have 1 for new thread, 1 for chat message maybe? No, chat doesn't create notification yet, only thread)
  // Actually, thread creation creates notification. Thread reply creates notification.
  // We did: A create thread -> B notification. B reply -> A notification.
  // A send chat -> No notification (realtime).

  const notificationsRes = await fetch(`${API_URL}/social/notifications`, {
    headers: { 'Authorization': `Bearer ${userB.token}` }
  });
  const notificationsData = await notificationsRes.json();
  const hasThreadNotif = notificationsData.notifications?.some(n => n.type === 'THREAD_NEW');
  console.log('Check Notifications (B):', notificationsRes.status, hasThreadNotif ? 'Success' : 'Fail');

  // Check unread count for B (should be 1 from chat message from A)
  // Wait, A sent chat message to B. B hasn't read it.
  const unreadRes = await fetch(`${API_URL}/chats/unread-count`, {
    headers: { 'Authorization': `Bearer ${userB.token}` }
  });
  const unreadData = await unreadRes.json();
  console.log('Check Unread Count (B):', unreadRes.status, unreadData.unreadCount > 0 ? `Success (${unreadData.unreadCount})` : 'Fail (0)');

  console.log('\n--- Verification Complete ---');
}

run().catch(console.error);
