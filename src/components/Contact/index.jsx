import { useEffect, useState } from 'react'
import AnimatedLetters from '../UI/AnimatedLetters'
import './index.scss'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faBriefcase,
  faEnvelope,
  faFileLines,
  faLocationDot,
  faPaperPlane,
} from '@fortawesome/free-solid-svg-icons'
import { useUIStore } from '../../store/ui'
import { handleContact } from '../../services/apiStore'
import Map from '../UI/Map'
import {
  faGithub,
  faGitlab,
  faLinkedin,
} from '@fortawesome/free-brands-svg-icons'

const Contact = () => {
  const [letterClass, setLetterClass] = useState('textAnimate')
  const [formStatus, setFormStatus] = useState(null)

  const resumeLink = useUIStore((state) => state.resumeLink)
  const setNotifyContent = useUIStore((state) => state.setNotifyContent)

  const contact1Array = 'Contact '.split('')
  const contact2Array = 'Me'.split('')

  useEffect(() => {
    setTimeout(() => {
      setLetterClass('textAnimateHover')
    }, 2000)
  }, [])

  useEffect(() => {
    if (formStatus) {
      if (formStatus.status == 'success') {
        setNotifyContent({
          msg: formStatus.msg,
          type: 'success',
        })
      } else {
        setNotifyContent({
          msg: formStatus.msg,
          type: 'error',
        })
      }
    }
  }, [formStatus])

  const handleSubmit = (e) => {
    e.preventDefault()

    const form = e.currentTarget
    const formData = new FormData(form)

    const data = {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: formData.get('phone'),
      sub: formData.get('subject'),
      msg: formData.get('message'),
    }

    if (
      !data.name.trim() ||
      !data.email.trim() ||
      !data.sub.trim() ||
      !data.msg.trim()
    ) {
      setFormStatus({
        status: 'failed',
        msg: 'A few required fields are still missing. Mind filling them in?',
      })
      return
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.email.trim())) {
      setFormStatus({
        status: 'failed',
        msg: 'That email address looks a little suspicious. Mind checking it once more?',
      })
      return
    }

    setFormStatus({ status: 'loading' })

    handleContact(data)
      .then((res) => {
        setFormStatus({
          status: res.success ? 'success' : 'failed',
          msg: res.msg,
        })
        form.reset()
      })
      .catch((e) => {
        setFormStatus({
          status: 'failed',
          msg: e.response?.data ? e.response?.data.msg : 'Something went wrong',
        })
      })
  }
  return (
    <div className="contact">
      <div className="textZone">
        <h1>
          <AnimatedLetters
            letterClass={letterClass}
            strArray={contact1Array}
            index={5}
          />
          <AnimatedLetters
            letterClass={letterClass}
            strArray={contact2Array}
            index={5}
          />
        </h1>
        <div className="sectionP">
          <p>
            I’m always open to discussing full-time roles, contract
            opportunities, and freelance projects, especially those involving
            ambitious ideas, challenging problems, or meaningful products. If
            you have an opportunity, project, question, or just want to connect,
            don’t hesitate to reach out using the form below.
          </p>
        </div>
        <div className="contactForm">
          <form onSubmit={handleSubmit} noValidate>
            <input type="text" name="name" placeholder="Name" required />
            <div className="inputWrapper">
              <input type="email" name="email" placeholder="Email" required />
              <input type="tel" name="phone" placeholder="Phone (optional)" />
            </div>
            <input type="text" name="subject" placeholder="Subject" required />
            <textarea
              name="message"
              placeholder="Enter your message here"
              required
            />
            <div className="honeypot" aria-hidden="true">
              <label htmlFor="website">Website</label>

              <input
                id="website"
                type="text"
                name="website"
                tabIndex="-1"
                autoComplete="off"
              />
            </div>
            <button
              type="submit"
              className={formStatus?.status == 'loading' ? 'loadBtn' : ''}
            >
              <FontAwesomeIcon icon={faPaperPlane} />
              <span className="buttonText">
                {formStatus?.status == 'loading' ? 'SENDING...' : 'SEND'}
              </span>
            </button>
          </form>
        </div>
      </div>
      <div className="contactContainer">
        <h3 className="contactBoxTitle">Let's Connect</h3>

        <div className="contactDetail">
          <FontAwesomeIcon icon={faLocationDot} />

          <div>
            {' '}
            Based in <span className="boldSpan">Oshawa, Ontario, Canada</span>
          </div>
        </div>

        <div className="contactDetail">
          <FontAwesomeIcon icon={faBriefcase} />

          <div>
            Currently open to{' '}
            <span className="boldSpan">
              Full-time, contract & freelance opportunities
            </span>
          </div>
        </div>

        <div className="contactDetail">
          <FontAwesomeIcon icon={faEnvelope} />

          <div>
            <a href="mailto:abhisan.work@gmail.com">abhisan.work@gmail.com</a>
          </div>
        </div>

        <div className="workPreference">Remote • Hybrid • GTA / Ontario</div>
        <div className="contactButtons">
          <a
            href={resumeLink}
            className="button"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faFileLines} />
            <span className="buttonText">RESUME</span>
          </a>
          <a
            href={'https://www.linkedin.com/in/abhiram-sankar/'}
            className="button"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faLinkedin} />
            <span className="buttonText">LINKEDIN</span>
          </a>
          <a
            href={'https://github.com/AbhiramSankar'}
            className="button"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faGithub} />
            <span className="buttonText">GITHUB</span>
          </a>
          <a
            href={'https://gitlab.com/AbhiramSankar'}
            className="button"
            target="_blank"
            rel="noopener noreferrer"
          >
            <FontAwesomeIcon icon={faGitlab} />
            <span className="buttonText">GITLAB</span>
          </a>
        </div>
      </div>
      <div className="mapContainer">
        <div className="mapWrapper">
          <Map />
        </div>
      </div>
    </div>
  )
}

export default Contact
