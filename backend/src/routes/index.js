const { Router } = require('express')
const { authRouter } = require('./modules/auth')
const { userRouter } = require('./modules/user')
const { socialRouter } = require('./modules/social')
const { messagingRouter } = require('./modules/messaging')
const { storageRouter } = require('./modules/storage')
const { contestsRouter } = require('./modules/contests')
const { integrationsRouter } = require('./modules/integrations')

const router = Router()
router.use('/auth', authRouter)
router.use('/users', userRouter)
router.use('/social', socialRouter)
router.use('/messaging', messagingRouter)
router.use('/storage', storageRouter)
router.use('/contests', contestsRouter)
router.use('/integrations', integrationsRouter)

module.exports = { router }
