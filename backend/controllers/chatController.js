const mongoose = require('mongoose');
const Chat = require('../models/Chat');
const Document = require('../models/Document');
const { runRagQuery } = require('../services/ragService');

const buildChatTitle = (prompt) => {
  const cleaned = (prompt || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Legal Research';
  return cleaned.length > 64 ? `${cleaned.slice(0, 61)}...` : cleaned;
};

// POST /api/chat
const sendMessage = async (req, res, next) => {
  try {
    const { message, chatId, documentIds = [] } = req.body;
    const trimmedMessage = (message || '').trim();

    if (!trimmedMessage) {
      return res.status(400).json({
        success: false,
        message: 'Research question cannot be empty.',
      });
    }

    let chat = null;
    if (chatId) {
      if (!mongoose.Types.ObjectId.isValid(chatId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid chat ID.',
        });
      }
      chat = await Chat.findOne({ _id: chatId, userId: req.user._id });
      if (!chat) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found.',
        });
      }
    }

    // Validate selected documentIds belong to the authenticated user
    let scopedDocIds = [];
    if (Array.isArray(documentIds) && documentIds.length > 0) {
      const validIds = documentIds.filter((id) =>
        mongoose.Types.ObjectId.isValid(id)
      );
      if (validIds.length > 0) {
        const ownedDocs = await Document.find({
          _id: { $in: validIds },
          userId: req.user._id,
          status: 'ready',
        }).select('_id');
        scopedDocIds = ownedDocs.map((d) => d._id);
      }
    } else if (chat && chat.documentIds && chat.documentIds.length > 0) {
      scopedDocIds = chat.documentIds;
    }

    // Check if the user has any ready documents at all
    const readyDocCount = await Document.countDocuments({
      userId: req.user._id,
      status: 'ready',
    });

    let ragResult;
    if (readyDocCount === 0) {
      ragResult = {
        answer:
          'You do not have any indexed legal PDF documents in your library yet. Please upload one or more PDF documents in the Document Library so I can research and cite them accurately.',
        sources: [],
        insufficientContext: true,
        searchMode: 'none',
      };
    } else {
      ragResult = await runRagQuery({
        userId: req.user._id,
        question: trimmedMessage,
        documentIds: scopedDocIds,
        chatHistory: chat ? chat.messages : [],
      });
    }

    if (!chat) {
      chat = new Chat({
        userId: req.user._id,
        title: buildChatTitle(trimmedMessage),
        documentIds: scopedDocIds,
        messages: [],
      });
    } else if (Array.isArray(documentIds)) {
      chat.documentIds = scopedDocIds;
    }

    const userMsg = {
      role: 'user',
      content: trimmedMessage,
      sources: [],
      createdAt: new Date(),
    };

    const assistantMsg = {
      role: 'assistant',
      content: ragResult.answer,
      sources: ragResult.sources,
      insufficientContext: ragResult.insufficientContext,
      createdAt: new Date(),
    };

    chat.messages.push(userMsg, assistantMsg);
    chat.lastMessageAt = new Date();
    await chat.save();

    res.json({
      success: true,
      chat,
      reply: assistantMsg,
      sources: ragResult.sources,
      searchMode: ragResult.searchMode,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/chat/history
const getChatHistory = async (req, res, next) => {
  try {
    const chats = await Chat.find({ userId: req.user._id })
      .sort({ lastMessageAt: -1 })
      .populate('documentIds', 'title originalName pageCount')
      .lean();

    const formatted = chats.map((c) => {
      const lastMsg =
        c.messages && c.messages.length > 0
          ? c.messages[c.messages.length - 1]
          : null;
      return {
        _id: c._id,
        title: c.title,
        documentIds: c.documentIds || [],
        messageCount: c.messages ? c.messages.length : 0,
        lastMessagePreview: lastMsg
          ? lastMsg.content.slice(0, 140)
          : '',
        lastMessageRole: lastMsg ? lastMsg.role : null,
        lastMessageAt: c.lastMessageAt,
        createdAt: c.createdAt,
      };
    });

    res.json({
      success: true,
      count: formatted.length,
      chats: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/chat/:id
const getChatById = async (req, res, next) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).populate('documentIds', 'title originalName pageCount');

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    res.json({
      success: true,
      chat,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/chat/:id
const deleteChat = async (req, res, next) => {
  try {
    const deleted = await Chat.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found.',
      });
    }

    res.json({
      success: true,
      message: 'Conversation deleted.',
      deletedId: deleted._id,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  sendMessage,
  getChatHistory,
  getChatById,
  deleteChat,
};
