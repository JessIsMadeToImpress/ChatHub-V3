import {
  users,
  friendships,
  chats,
  chatParticipants,
  messages,
  type User,
  type UpsertUser,
  type UpdateUser,
  type Friendship,
  type InsertFriendship,
  type Chat,
  type InsertChat,
  type ChatParticipant,
  type Message,
  type InsertMessage,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, asc } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, user: UpdateUser): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  searchUsers(query: string): Promise<User[]>;

  // Friend operations
  sendFriendRequest(userId: string, friendUsername: string): Promise<Friendship>;
  getFriendRequests(userId: string): Promise<(Friendship & { user: User; friend: User })[]>;
  acceptFriendRequest(userId: string, friendshipId: string): Promise<void>;
  declineFriendRequest(userId: string, friendshipId: string): Promise<void>;
  getFriends(userId: string): Promise<User[]>;

  // Chat operations
  createDirectMessage(userId: string, friendId: string): Promise<Chat>;
  createGroupChat(userId: string, name: string): Promise<Chat>;
  getUserChats(userId: string): Promise<(Chat & { participants: (ChatParticipant & { user: User })[]; lastMessage?: Message & { sender: User } })[]>;
  getChat(chatId: string, userId: string): Promise<(Chat & { participants: (ChatParticipant & { user: User })[] }) | undefined>;
  addUserToChat(chatId: string, userId: string, addedBy: string): Promise<void>;
  removeUserFromChat(chatId: string, userId: string): Promise<void>;

  // Message operations
  sendMessage(message: InsertMessage): Promise<Message & { sender: User }>;
  getChatMessages(chatId: string, userId: string, limit?: number, offset?: number): Promise<(Message & { sender: User })[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, userData: UpdateUser): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async searchUsers(query: string): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(or(
        eq(users.username, query),
        eq(users.displayName, query)
      ))
      .limit(10);
  }

  // Friend operations
  async sendFriendRequest(userId: string, friendUsername: string): Promise<Friendship> {
    const friend = await this.getUserByUsername(friendUsername);
    if (!friend) {
      throw new Error("User not found");
    }
    if (friend.id === userId) {
      throw new Error("Cannot send friend request to yourself");
    }

    // Check if friendship already exists
    const existingFriendship = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.userId, userId), eq(friendships.friendId, friend.id)),
          and(eq(friendships.userId, friend.id), eq(friendships.friendId, userId))
        )
      );

    if (existingFriendship.length > 0) {
      throw new Error("Friend request already exists");
    }

    const [friendship] = await db
      .insert(friendships)
      .values({
        userId,
        friendId: friend.id,
        status: "pending",
      })
      .returning();

    return friendship;
  }

  async getFriendRequests(userId: string): Promise<(Friendship & { user: User; friend: User })[]> {
    return await db
      .select({
        id: friendships.id,
        userId: friendships.userId,
        friendId: friendships.friendId,
        status: friendships.status,
        createdAt: friendships.createdAt,
        user: users,
        friend: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          username: users.username,
          displayName: users.displayName,
          status: users.status,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
        },
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.userId, users.id))
      .where(and(eq(friendships.friendId, userId), eq(friendships.status, "pending")));
  }

  async acceptFriendRequest(userId: string, friendshipId: string): Promise<void> {
    await db
      .update(friendships)
      .set({ status: "accepted" })
      .where(and(eq(friendships.id, friendshipId), eq(friendships.friendId, userId)));
  }

  async declineFriendRequest(userId: string, friendshipId: string): Promise<void> {
    await db
      .delete(friendships)
      .where(and(eq(friendships.id, friendshipId), eq(friendships.friendId, userId)));
  }

  async getFriends(userId: string): Promise<User[]> {
    const friendsAsUser = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        username: users.username,
        displayName: users.displayName,
        status: users.status,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.friendId, users.id))
      .where(and(eq(friendships.userId, userId), eq(friendships.status, "accepted")));

    const friendsAsFriend = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        profileImageUrl: users.profileImageUrl,
        username: users.username,
        displayName: users.displayName,
        status: users.status,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(friendships)
      .innerJoin(users, eq(friendships.userId, users.id))
      .where(and(eq(friendships.friendId, userId), eq(friendships.status, "accepted")));

    return [...friendsAsUser, ...friendsAsFriend];
  }

  // Chat operations
  async createDirectMessage(userId: string, friendId: string): Promise<Chat> {
    // Check if DM already exists - simplified approach
    const allDMs = await db
      .select()
      .from(chats)
      .where(eq(chats.type, "dm"));

    for (const chat of allDMs) {
      const participants = await db
        .select()
        .from(chatParticipants)
        .where(eq(chatParticipants.chatId, chat.id));
      
      const participantIds = participants.map(p => p.userId);
      if (participantIds.includes(userId) && participantIds.includes(friendId)) {
        return chat;
      }
    }

    // Create new DM
    const [chat] = await db
      .insert(chats)
      .values({
        type: "dm",
        createdBy: userId,
      })
      .returning();

    // Add participants
    await db.insert(chatParticipants).values([
      { chatId: chat.id, userId },
      { chatId: chat.id, userId: friendId },
    ]);

    return chat;
  }

  async createGroupChat(userId: string, name: string, participantIds: string[] = []): Promise<Chat> {
    const [chat] = await db
      .insert(chats)
      .values({
        name,
        type: "group",
        createdBy: userId,
      })
      .returning();

    // Add creator as admin
    await db.insert(chatParticipants).values({
      chatId: chat.id,
      userId,
      isAdmin: true,
    });

    // Add selected friends as participants
    if (participantIds.length > 0) {
      const participantValues = participantIds.map(participantId => ({
        chatId: chat.id,
        userId: participantId,
        isAdmin: false,
      }));
      
      await db.insert(chatParticipants).values(participantValues);
    }

    return chat;
  }

  async getUserChats(userId: string): Promise<(Chat & { participants: (ChatParticipant & { user: User })[]; lastMessage?: Message & { sender: User } })[]> {
    const userChats = await db
      .select()
      .from(chats)
      .innerJoin(chatParticipants, eq(chats.id, chatParticipants.chatId))
      .where(eq(chatParticipants.userId, userId))
      .orderBy(desc(chats.createdAt));

    const chatIds = userChats.map(chat => chat.chats.id);
    
    // Get all participants for these chats
    const allParticipants = await db
      .select()
      .from(chatParticipants)
      .innerJoin(users, eq(chatParticipants.userId, users.id))
      .where(or(...chatIds.map(id => eq(chatParticipants.chatId, id))));

    // Get last message for each chat
    const lastMessages = await db
      .select()
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(or(...chatIds.map(id => eq(messages.chatId, id))))
      .orderBy(desc(messages.createdAt));

    return userChats.map(({ chats: chat }) => {
      const participants = allParticipants
        .filter(p => p.chat_participants.chatId === chat.id)
        .map(p => ({
          ...p.chat_participants,
          user: p.users,
        }));

      const lastMessage = lastMessages
        .filter(m => m.messages.chatId === chat.id)
        .sort((a, b) => new Date(b.messages.createdAt!).getTime() - new Date(a.messages.createdAt!).getTime())[0];

      return {
        ...chat,
        participants,
        lastMessage: lastMessage ? {
          ...lastMessage.messages,
          sender: lastMessage.users,
        } : undefined,
      };
    });
  }

  async getChat(chatId: string, userId: string): Promise<(Chat & { participants: (ChatParticipant & { user: User })[] }) | undefined> {
    // Verify user is participant
    const userParticipant = await db
      .select()
      .from(chatParticipants)
      .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, userId)));

    if (userParticipant.length === 0) {
      return undefined;
    }

    const [chat] = await db.select().from(chats).where(eq(chats.id, chatId));
    if (!chat) return undefined;

    const participants = await db
      .select()
      .from(chatParticipants)
      .innerJoin(users, eq(chatParticipants.userId, users.id))
      .where(eq(chatParticipants.chatId, chatId));

    return {
      ...chat,
      participants: participants.map(p => ({
        ...p.chat_participants,
        user: p.users,
      })),
    };
  }

  async addUserToChat(chatId: string, userId: string, addedBy: string): Promise<void> {
    // Verify addedBy is admin for group chats
    const chat = await db.select().from(chats).where(eq(chats.id, chatId));
    if (!chat[0]) throw new Error("Chat not found");

    if (chat[0].type === "group") {
      const adminParticipant = await db
        .select()
        .from(chatParticipants)
        .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, addedBy), eq(chatParticipants.isAdmin, true)));

      if (adminParticipant.length === 0) {
        throw new Error("Only admins can add users to group chats");
      }
    }

    await db.insert(chatParticipants).values({
      chatId,
      userId,
    });
  }

  async removeUserFromChat(chatId: string, userId: string): Promise<void> {
    await db
      .delete(chatParticipants)
      .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, userId)));
  }

  // Message operations
  async sendMessage(message: InsertMessage): Promise<Message & { sender: User }> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();

    const sender = await this.getUser(message.senderId);
    if (!sender) throw new Error("Sender not found");

    return {
      ...newMessage,
      sender,
    };
  }

  async getChatMessages(chatId: string, userId: string, limit = 50, offset = 0): Promise<(Message & { sender: User })[]> {
    // Verify user is participant
    const userParticipant = await db
      .select()
      .from(chatParticipants)
      .where(and(eq(chatParticipants.chatId, chatId), eq(chatParticipants.userId, userId)));

    if (userParticipant.length === 0) {
      throw new Error("User is not a participant in this chat");
    }

    const chatMessages = await db
      .select()
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.chatId, chatId))
      .orderBy(desc(messages.createdAt))
      .limit(limit)
      .offset(offset);

    return chatMessages.map(m => ({
      ...m.messages,
      sender: m.users,
    })).reverse(); // Reverse to show newest at bottom
  }
}

export const storage = new DatabaseStorage();
